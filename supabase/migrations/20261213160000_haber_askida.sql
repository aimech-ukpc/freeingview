-- Haber modülü askıda (ürün sahibinin kararı, 13 Aralık 2026): kaynaklar mumdaki olayı açıklamıyor.
-- Toplama durur; tablolar, toplanan veri ve news-run fonksiyonu yerinde kalır. Geri açmak: tfa-news zamanlayıcısını yeniden kur
-- (20261213140000_haber_toplayici.sql'deki blok) ve kaynakları active = true yap.
update public.news_sources set active = false where active;
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'tfa-news';
  end if;
end $$;
