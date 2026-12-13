-- Haber toplayıcı devrede: news-run (Supabase fonksiyonu) pg_cron ile 3 dakikada bir. Tasarım: docs/haber-modulu.md

-- kaynak sağlığı (haberler sayfası ve yönetim gösterir)
alter table public.news_sources add column if not exists last_at timestamptz;   -- son deneme
alter table public.news_sources add column if not exists last_ok timestamptz;   -- son başarılı okuma
alter table public.news_sources add column if not exists last_err text;
alter table public.news_sources add column if not exists last_n int;            -- son okumada gelen paylaşım
grant select (kind, active, last_ok, last_err, last_n) on public.news_sources to anon, authenticated;

-- ücretsiz kaynaklar. Adresler buradan doğrulanamadı: çalışmayan kaynak sayfada "okunamadı" görünür ve yönetimden kapatılır.
insert into public.news_sources (id, kind, handle, name, lang, active) values
  ('theblock', 'rss', 'https://www.theblock.co/rss.xml', 'The Block', 'en', true),
  ('bitcoinmagazine', 'rss', 'https://bitcoinmagazine.com/.rss/full/', 'Bitcoin Magazine', 'en', true),
  ('cryptoslate', 'rss', 'https://cryptoslate.com/feed/', 'CryptoSlate', 'en', true),
  ('gn-kripto-tr', 'rss', 'https://news.google.com/rss/search?q=kripto+para&hl=tr&gl=TR&ceid=TR:tr', 'Google Haberler · kripto', 'tr', true),
  ('gn-bitcoin-tr', 'rss', 'https://news.google.com/rss/search?q=bitcoin&hl=tr&gl=TR&ceid=TR:tr', 'Google Haberler · bitcoin', 'tr', true),
  ('gn-crypto-en', 'rss', 'https://news.google.com/rss/search?q=crypto+OR+bitcoin+when:1d&hl=en-US&gl=US&ceid=US:en', 'Google News · crypto', 'en', true),
  ('koinbulteni', 'rss', 'https://koinbulteni.com/feed', 'Koin Bülteni', 'tr', true),
  ('cointurk', 'rss', 'https://coin-turk.com/feed', 'CoinTürk', 'tr', true)
on conflict (id) do nothing;
update public.news_sources set active = true where id = 'binance-duyuru';   -- ücretsiz; resmî olmayan uç, bozulursa sayfada görünür

-- çalışma kilidi (alerts_lock ile aynı düzen)
create or replace function public.news_lock(gap_sec int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  insert into public.app_kv (k, v, updated_at) values ('news_run', '{}'::jsonb, now() - interval '1 day') on conflict (k) do nothing;
  update public.app_kv set updated_at = now() where k = 'news_run' and updated_at < now() - make_interval(secs => gap_sec) returning true into ok;
  return coalesce(ok, false);
end $$;
revoke all on function public.news_lock(int) from public, anon, authenticated;
grant execute on function public.news_lock(int) to service_role;

-- haberler sayfası: en yeni paylaşımlar (isteğe bağlı parite ve dil süzgeci)
create or replace function public.news_latest(p_sym text default null, p_lang text default null, p_limit int default 100)
returns table (id bigint, src text, src_name text, lang text, author text, title text, url text, published_at timestamptz, syms text[], px jsonb)
language sql stable security invoker set search_path = public as $$
  select n.id, n.src, s.name, s.lang, n.author, n.title, n.url, n.published_at, n.syms, n.px
  from public.news_items n left join public.news_sources s on s.id = n.src
  where (p_sym is null or n.syms @> array[upper(p_sym)]) and (p_lang is null or s.lang = p_lang) and n.published_at <= now() + interval '5 minutes'
  order by n.published_at desc
  limit least(greatest(coalesce(p_limit, 100), 1), 300)
$$;
revoke all on function public.news_latest(text, text, int) from public;
grant execute on function public.news_latest(text, text, int) to anon, authenticated;
grant select (lang) on public.news_sources to anon, authenticated;

-- zamanlayıcı: 3 dakikada bir
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-news';
    perform cron.schedule('tfa-news', '*/3 * * * *', $c$
      select net.http_post(
        url := 'https://txzokjwyouzwyomntxse.supabase.co/functions/v1/news-run',
        body := '{"cron":true}'::jsonb,
        headers := '{"Content-Type":"application/json"}'::jsonb,
        timeout_milliseconds := 30000);
    $c$);
  end if;
end $$;
