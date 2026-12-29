#!/usr/bin/env bash
# Yerel geliştirme/test için gerçek Supabase bileşenleri (Postgres, GoTrue, PostgREST, Storage) + küçük bir ağ geçidi.
# Supabase CLI kullanabiliyorsanız `supabase start` da aynı işi görür. Buradaki parola ve anahtarlar yalnızca yereldir.
set -euo pipefail
cd "$(dirname "$0")/.."
NET=esnaf-net; PW=postgres; SECRET=super-secret-jwt-token-with-at-least-32-characters-long
docker rm -f esnaf-db esnaf-auth esnaf-rest esnaf-storage >/dev/null 2>&1 || true
docker network create $NET >/dev/null 2>&1 || true
docker run -d --name esnaf-db --network $NET -p 127.0.0.1:54322:5432 -e POSTGRES_PASSWORD=$PW -e JWT_SECRET=$SECRET supabase/postgres:17.6.1.063 >/dev/null
q() { docker exec -i -e PGPASSWORD=$PW esnaf-db psql -v ON_ERROR_STOP=1 -q -h 127.0.0.1 -U "$1" -d postgres; }
for _ in $(seq 60); do echo 'select 1' | q supabase_admin >/dev/null 2>&1 && break; sleep 1; done
q supabase_admin <<SQL
alter user authenticator password '$PW'; alter user supabase_auth_admin password '$PW'; alter user supabase_storage_admin password '$PW';
SQL
docker run -d --name esnaf-auth --network $NET -p 127.0.0.1:54331:9999 \
  -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 -e API_EXTERNAL_URL=http://127.0.0.1:54321 -e GOTRUE_SITE_URL=http://127.0.0.1:5173 \
  -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:$PW@esnaf-db:5432/postgres \
  -e GOTRUE_JWT_SECRET=$SECRET -e GOTRUE_JWT_AUD=authenticated -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_EXP=3600 \
  -e GOTRUE_DISABLE_SIGNUP=true -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true -e GOTRUE_MAILER_AUTOCONFIRM=true supabase/gotrue:v2.184.0 >/dev/null
docker run -d --name esnaf-rest --network $NET -p 127.0.0.1:54332:3000 \
  -e PGRST_DB_URI=postgres://authenticator:$PW@esnaf-db:5432/postgres -e PGRST_DB_SCHEMAS=public -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET=$SECRET postgrest/postgrest:v14.1 >/dev/null
KEYS=$(SECRET=$SECRET node -e '
const c=require("crypto"),b=o=>Buffer.from(typeof o=="string"?o:JSON.stringify(o)).toString("base64url");
for(const role of ["anon","service_role"]){const h=b({alg:"HS256",typ:"JWT"})+"."+b({iss:"supabase-demo",role,exp:1983812996});
console.log(h+"."+c.createHmac("sha256",process.env.SECRET).update(h).digest("base64url"))}')
ANON=$(sed -n 1p <<<"$KEYS"); SERVICE=$(sed -n 2p <<<"$KEYS")
docker run -d --name esnaf-storage --network $NET -p 127.0.0.1:54333:5000 \
  -e ANON_KEY=$ANON -e SERVICE_KEY=$SERVICE -e AUTH_JWT_SECRET=$SECRET -e PGRST_JWT_SECRET=$SECRET -e POSTGREST_URL=http://esnaf-rest:3000 \
  -e DATABASE_URL=postgres://supabase_storage_admin:$PW@esnaf-db:5432/postgres -e FILE_SIZE_LIMIT=52428800 -e STORAGE_BACKEND=file \
  -e FILE_STORAGE_BACKEND_PATH=/var/lib/storage -e TENANT_ID=stub -e REGION=stub -e GLOBAL_S3_BUCKET=stub supabase/storage-api:v1.33.0 >/dev/null
for _ in $(seq 60); do
  [ "$(echo "select (to_regclass('storage.objects') is not null and exists(select 1 from information_schema.columns where table_schema='storage' and table_name='buckets' and column_name='public') and to_regclass('auth.identities') is not null)::int" | docker exec -i -e PGPASSWORD=$PW esnaf-db psql -tA -h 127.0.0.1 -U supabase_admin -d postgres)" = 1 ] && break; sleep 1; done
sleep 2
for f in supabase/migrations/*.sql; do q postgres < "$f"; done
echo "notify pgrst, 'reload schema'" | q postgres
cat > .env.local-supabase <<ENV
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_PUBLISHABLE_KEY=$ANON
SUPABASE_SECRET_KEY=$SERVICE
APP_ENCRYPTION_KEY=$(openssl rand -hex 32)
SETUP_CODE=yerel-kurulum
PUBLIC_URL=http://127.0.0.1:8787
PORT=8787
ENV
echo "Hazır. Ortam: .env.local-supabase — ağ geçidi için: node scripts/local-gateway.mjs"
