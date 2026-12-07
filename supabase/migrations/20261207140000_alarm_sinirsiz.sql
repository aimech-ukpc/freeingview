-- Ürün kararı (7 Ara 2026): çizim ve alarm ücretsiz ve sınırsız; para yalnızca AI kullanımından.
-- Plan ayrımı kaldırıldı. Kalan tek sınır kötüye kullanım koruması: kullanıcı başına 200 etkin alarm (sunucu her dakika hepsini tarar).
create or replace function public.alerts_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not new.active then return new; end if;
  if tg_op = 'UPDATE' and old.active then return new; end if;
  select count(*) into n from public.alerts a where a.user_id = new.user_id and a.active and a.id <> new.id;
  if n >= 200 then raise exception 'alarm sınırı: en fazla 200 etkin alarm' using errcode = 'P0001'; end if;
  return new;
end $$;
