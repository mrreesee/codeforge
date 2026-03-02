#!/bin/bash
service postgresql start
su - postgres -c "psql -tc \"SELECT 1 FROM pg_database WHERE datname = 'codeforge_db'\" | grep -q 1 || psql -c \"CREATE DATABASE codeforge_db;\""
su - postgres -c "psql -c \"CREATE USER codeforge WITH PASSWORD 'codeforge123';\"" || true
su - postgres -c "psql -c \"GRANT ALL PRIVILEGES ON DATABASE codeforge_db TO codeforge;\""
