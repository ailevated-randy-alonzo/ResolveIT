#!/bin/sh
set -eu
psql -v ON_ERROR_STOP=1 --username postgres --set=app_password="$APP_DB_PASSWORD" <<'SQL'
CREATE ROLE resolveit LOGIN PASSWORD :'app_password' NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE resolveit OWNER resolveit;
CREATE DATABASE resolveit_test OWNER resolveit;
SQL
