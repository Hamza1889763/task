# ---------- TaskBoard Database (PostgreSQL 16) ----------
FROM postgres:16-alpine

ENV POSTGRES_DB=taskboard \
    POSTGRES_USER=taskboard

# Scripts in this folder run automatically the first time the data dir is empty
COPY init.sql /docker-entrypoint-initdb.d/01-init.sql

EXPOSE 5432

HEALTHCHECK --interval=10s --timeout=3s --retries=10 \
  CMD pg_isready -U taskboard -d taskboard || exit 1
