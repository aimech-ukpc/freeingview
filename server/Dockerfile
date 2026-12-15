# Gogili iş sunucusu. Bağlam: repo kökü (expr.js ve supabase/functions/_shared gerekiyor)
#   docker build -f server/Dockerfile -t gogili-worker .
FROM denoland/deno:2.9.6
WORKDIR /app
COPY expr.js ./expr.js
COPY supabase/functions/_shared ./supabase/functions/_shared
COPY server ./server
WORKDIR /app/server
RUN deno cache main.ts
# kök kullanıcı: Fly diski (/data) kök sahipli bağlanıyor; işlem bandı oraya yazar
EXPOSE 8080
CMD ["run", "--allow-net", "--allow-env", "--allow-read=..,/data", "--allow-write=/data", "main.ts"]
