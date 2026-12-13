-- Akış süzgeci doğrulaması için saniyelik akış kaydı (tasarım: docs/akis-suzgeci.md).
-- İş sunucusu FLOW1S=1 ile yazar; birkaç paritenin her dakikası tek satır, 60'lık dizilerle. 14 gün saklanır. Bugün boş.
create table if not exists public.flow_1s (
  sym text not null,
  t timestamptz not null,          -- dakikanın başı
  b real[] not null,               -- saniye başına agresif alış $
  s real[] not null,               -- saniye başına agresif satış $
  n int[] not null,                -- saniye başına işlem sayısı
  c real[] not null,               -- saniye sonu fiyatı (boş saniyede bir önceki)
  primary key (sym, t),
  check (cardinality(b) = 60 and cardinality(s) = 60 and cardinality(n) = 60 and cardinality(c) = 60)
);
alter table public.flow_1s enable row level security;   -- politika yok: yalnızca sunucu ve doğrulama aracı (service_role)
revoke all on public.flow_1s from anon, authenticated;

-- toplu yazma: [{sym, t (ms), b, s, n, c}]; aynı dakika tekrar gelirse yenisi yazılır
create or replace function public.flow1s_write(p jsonb) returns int
language sql security definer set search_path = '' as $$
  with r as (
    select distinct on (x->>'sym', (x->>'t')::bigint) x->>'sym' as sym, to_timestamp((x->>'t')::bigint / 1000.0) as t,
      array(select jsonb_array_elements_text(x->'b'))::real[] as b, array(select jsonb_array_elements_text(x->'s'))::real[] as s,
      array(select jsonb_array_elements_text(x->'n'))::int[] as n, array(select jsonb_array_elements_text(x->'c'))::real[] as c
    from jsonb_array_elements(p) with ordinality as e(x, o) order by x->>'sym', (x->>'t')::bigint, o desc
  ), ins as (
    insert into public.flow_1s (sym, t, b, s, n, c) select sym, t, b, s, n, c from r
    on conflict (sym, t) do update set b = excluded.b, s = excluded.s, n = excluded.n, c = excluded.c returning 1
  ) select count(*)::int from ins
$$;
revoke all on function public.flow1s_write(jsonb) from public, anon, authenticated;
grant execute on function public.flow1s_write(jsonb) to service_role;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-flow1s-clean';
    perform cron.schedule('tfa-flow1s-clean', '47 3 * * *', $c$delete from public.flow_1s where t < now() - interval '14 days'$c$);
  end if;
end $$;
