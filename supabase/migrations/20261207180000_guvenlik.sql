-- Lansman öncesi güvenlik denetimi (7 Ara 2026): Supabase yeni fonksiyonlara anon'a varsayılan çalıştırma izni verir.
-- is_pro herhangi bir kullanıcı id'si için Pro durumunu söylüyordu; girişsiz erişim kapatıldı.
revoke execute on function public.is_pro(uuid) from anon;
