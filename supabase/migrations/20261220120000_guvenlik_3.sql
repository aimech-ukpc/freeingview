-- Güvenlik taraması (20 Aralık 2026) düzeltmeleri. İdempotent.
--
-- 1) Hediye Pro kötüye kullanımı: e-posta karşılaştırmadan önce sadeleştirilir
--    (küçük harf, "+etiket" atılır, Gmail'de noktalar atılır, googlemail.com → gmail.com).
--    Tek kullanımlık e-posta alan adlarına hediye verilmez (hesap yine açılır, ücretsiz planla).
--    Eski kayıtlar (yalnızca küçük harfli özet) da kontrol edilir: daha önce hediye alan tekrar alamaz.
-- 2) alerts-run artık yalnızca zamanlayıcının gönderdiği gizli anahtarla çalışır (x-cron-key).
--    Anahtar app_kv'de (yalnızca service_role okur); pg_cron her çağrıda oradan okur.
-- 3) Yazma kuralı olmayan, yalnızca sunucunun yazdığı tablolarda anon/authenticated yazma yetkisi
--    geri alınır (RLS zaten engelliyor; bu ikinci savunma hattı). Okuma yetkisine dokunulmaz.

-- 1) e-posta sadeleştirme ------------------------------------------------------
create or replace function public.email_norm(e text) returns text
language plpgsql immutable set search_path = '' as $$
declare s text := lower(trim(coalesce(e, ''))); i int; l text; d text;
begin
  i := position('@' in reverse(s));
  if i = 0 then return s; end if;
  l := left(s, length(s) - i); d := right(s, i - 1);
  l := split_part(l, '+', 1);
  if d in ('gmail.com', 'googlemail.com') then l := replace(l, '.', ''); d := 'gmail.com'; end if;
  return l || '@' || d;
end $$;

-- Tek kullanımlık e-posta alan adları (liste eksiksiz olamaz; en yaygınlar). Alt alan adları da sayılır.
create or replace function public.email_disposable(e text) returns boolean
language sql immutable set search_path = '' as $$
  select exists (
    select 1 from unnest(array[
      'mailinator.com','guerrillamail.com','guerrillamail.net','guerrillamail.org','guerrillamailblock.com','sharklasers.com','grr.la',
      '10minutemail.com','10minutemail.net','temp-mail.org','temp-mail.io','tempmail.com','tempmail.net','tempmail.dev','tempmailo.com',
      'tempail.com','tmpmail.org','tmpmail.net','yopmail.com','yopmail.fr','yopmail.net','trashmail.com','trashmail.de','trashmail.net',
      'getnada.com','nada.email','dispostable.com','maildrop.cc','throwawaymail.com','mohmal.com','emailondeck.com','fakeinbox.com',
      'mintemail.com','mailnesia.com','spamgourmet.com','mailcatch.com','moakt.com','minuteinbox.com','burnermail.io','inboxkitten.com',
      'mail.tm','mail.gw','emailfake.com','email-fake.com','luxusmail.org','tempr.email','discard.email','spambox.us','mytemp.email',
      'fakemail.net','mailpoof.com','dropmail.me','10mail.org','emltmp.com','correotemporal.org','byom.de','33mail.com','anonaddy.me'
    ]) as x(dom)
    where lower(split_part(trim(coalesce(e, '')), '@', 2)) = x.dom
       or lower(split_part(trim(coalesce(e, '')), '@', 2)) like '%.' || x.dom
  )
$$;

revoke all on function public.email_norm(text) from public, anon, authenticated;
revoke all on function public.email_disposable(text) from public, anon, authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email) on conflict (id) do nothing;
  -- Hediye: bir hata olursa kaydı asla engellemez, yalnızca hediye verilmez.
  begin
    if coalesce(new.email, '') <> '' and not public.email_disposable(new.email)
       and not exists (select 1 from public.trial_claims   -- eski biçim (yalnızca küçük harf) ile alınmış hediye
                       where email_hash = encode(sha256(convert_to(lower(trim(new.email)), 'UTF8')), 'hex')) then
      insert into public.trial_claims (email_hash)
        values (encode(sha256(convert_to(public.email_norm(new.email), 'UTF8')), 'hex'))
        on conflict do nothing;
      if found then
        update public.profiles set plan = 'pro', pro_trial = true, pro_until = now() + interval '30 days'
          where id = new.id and plan = 'free';
      end if;
    end if;
  exception when others then null;
  end;
  return new;
end $$;

-- 2) alerts-run zamanlayıcı anahtarı -------------------------------------------
insert into public.app_kv (k, v, updated_at)
  values ('cron_key', jsonb_build_object('key', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')), now())
  on conflict (k) do nothing;

do $do$
begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-alerts';
    perform cron.schedule('tfa-alerts', '* * * * *', $cron$
  select net.http_post(
    url := 'https://txzokjwyouzwyomntxse.supabase.co/functions/v1/alerts-run',
    body := '{"cron":true}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-key', coalesce((select v->>'key' from public.app_kv where k = 'cron_key'), '')),
    timeout_milliseconds := 25000);
$cron$);
  end if;
end $do$;

-- 3) yalnızca sunucunun yazdığı tablolar: istemci rollerinden yazma yetkisini al ----
do $do$
declare t text;
begin
  foreach t in array array['profiles','ai_log','alert_log','app_kv','big_trades','briefs','client_errors','events',
                           'feedback','flow_1h','flow_1m','flow_log','liq_log','scan_hits'] loop
    if to_regclass('public.' || t) is not null then
      execute format('revoke insert, update, delete, truncate on public.%I from anon, authenticated', t);
    end if;
  end loop;
end $do$;
