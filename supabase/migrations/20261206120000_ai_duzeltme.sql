-- AI düzeltme turu: model eylemi hatalı döndürürse uygulama bir kez düzeltme ister; bu tur haktan düşmez.
-- fix=true kayıtlar ayrıca işaretlenir (maliyet takibi için), hız ve hak sayımına girmez.
alter table public.ai_log add column if not exists fix boolean not null default false;
create index if not exists ai_log_user_at on public.ai_log (user_id, at desc);
