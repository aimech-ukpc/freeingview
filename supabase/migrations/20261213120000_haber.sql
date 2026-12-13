-- Haber / paylaşım takibi (tasarım: docs/haber-modulu.md). İş sunucusu NEWS=1 ile yazar; bugün hiçbir yerde toplanmıyor.

-- Kaynaklar: yalnızca sunucu (service_role) ve yönetim okur/yazar
create table if not exists public.news_sources (
  id text primary key check (id ~ '^[a-z0-9_-]{2,40}$'),
  kind text not null check (kind in ('rss', 'bsky', 'x', 'binance')),
  handle text not null,            -- rss: besleme adresi · bsky: kullanıcı adı · x: sayısal kullanıcı kimliği · binance: boş
  name text not null,
  lang text not null default 'en',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.news_sources enable row level security;   -- istemci yalnızca id ve ad sütunlarını okuyabilir (aşağıda)

-- Paylaşımlar: yalnızca başlık/kısa metin + bağlantı (içerik saklanmaz)
create table if not exists public.news_items (
  id bigint generated always as identity primary key,
  src text not null references public.news_sources(id) on delete cascade,
  ext_id text not null,
  url text not null default '',
  author text not null default '',
  title text not null check (length(title) between 1 and 500),
  published_at timestamptz not null,
  fetched_at timestamptz not null default now(),
  syms text[] not null default '{}',   -- ilgili pariteler (BTCUSDT …), en fazla 5
  px jsonb,                            -- paylaşım anındaki fiyat {sym: fiyat}; yalnızca canlı yakalananlarda
  ret jsonb,                           -- ileride: sonraki 15 dk / 1 sa / 4 sa getiri {sym: {"15m": %, …}}
  unique (src, ext_id)
);
create index if not exists news_items_syms on public.news_items using gin (syms);
create index if not exists news_items_pub on public.news_items (published_at desc);
alter table public.news_items enable row level security;
drop policy if exists news_items_read on public.news_items;
create policy news_items_read on public.news_items for select to anon, authenticated using (true);
revoke all on public.news_items from anon, authenticated;
grant select on public.news_items to anon, authenticated;
revoke all on public.news_sources from anon, authenticated;

-- Grafik için: bir paritenin zaman aralığındaki paylaşımları (eskiden yeniye). Mum eşleştirmesi istemcide: floor(published_at / tf)
create or replace function public.news_for(p_sym text, p_from timestamptz, p_to timestamptz default now(), p_limit int default 200)
returns table (id bigint, src text, src_name text, author text, title text, url text, published_at timestamptz, px numeric)
language sql stable security invoker set search_path = public as $$
  select n.id, n.src, s.name, n.author, n.title, n.url, n.published_at, (n.px ->> upper(p_sym))::numeric
  from public.news_items n left join public.news_sources s on s.id = n.src
  where n.syms @> array[upper(p_sym)] and n.published_at >= p_from and n.published_at < p_to
  order by n.published_at
  limit least(greatest(coalesce(p_limit, 200), 1), 500)
$$;
revoke all on function public.news_for(text, timestamptz, timestamptz, int) from public;
grant execute on function public.news_for(text, timestamptz, timestamptz, int) to anon, authenticated;
-- news_for, news_sources'u invoker olarak okur; kaynak adını göstermek için yalnızca ad sütunu açılır
drop policy if exists news_sources_name on public.news_sources;
create policy news_sources_name on public.news_sources for select to anon, authenticated using (true);
grant select (id, name) on public.news_sources to anon, authenticated;

-- Başlangıç kaynakları: genel kripto haberleri (RSS). Adresler sunucu ilk çalıştığında doğrulanmalı.
-- Binance duyuru ucu resmî değil: kapalı başlar. X ve Bluesky hesapları ürün sahibi seçince eklenir.
insert into public.news_sources (id, kind, handle, name, lang, active) values
  ('coindesk', 'rss', 'https://www.coindesk.com/arc/outboundfeeds/rss/', 'CoinDesk', 'en', true),
  ('cointelegraph', 'rss', 'https://cointelegraph.com/rss', 'Cointelegraph', 'en', true),
  ('decrypt', 'rss', 'https://decrypt.co/feed', 'Decrypt', 'en', true),
  ('binance-duyuru', 'binance', '', 'Binance duyuruları', 'en', false)
on conflict (id) do nothing;

-- saklama: 365 gün
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-news-clean';
    perform cron.schedule('tfa-news-clean', '41 3 * * *', $c$delete from public.news_items where published_at < now() - interval '365 days'$c$);
  end if;
end $$;
