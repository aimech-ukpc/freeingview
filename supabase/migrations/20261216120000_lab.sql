-- Laboratuvar günlük sonuçları (tasarım: docs/arastirma-lab.md). İş sunucusu her biten UTC günü için yazar; lab.html okur.
-- Yalnızca özet sayılar (ham veri yok): herkes okuyabilir, yalnızca sunucu yazar.
create table if not exists public.lab_daily (
  day date not null,
  sym text not null,                 -- parite ya da 'BTCUSDT-ETHUSDT' (öncü-takipçi)
  kind text not null check (kind in ('quality', 'flow_ic', 'spectral', 'lag')),
  data jsonb not null,
  computed_at timestamptz not null default now(),
  version int not null default 1,    -- hesap yöntemi sürümü (değişirse yeniden hesaplanır)
  primary key (day, sym, kind)
);
alter table public.lab_daily enable row level security;
drop policy if exists lab_daily_read on public.lab_daily;
create policy lab_daily_read on public.lab_daily for select to anon, authenticated using (true);
revoke all on public.lab_daily from anon, authenticated;
grant select on public.lab_daily to anon, authenticated;
