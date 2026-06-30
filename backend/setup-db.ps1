$env:PGPASSWORD = "postgres"
psql -h localhost -U postgres -d rfid_management -c "CREATE EXTENSION IF NOT EXISTS citext; CREATE EXTENSION IF NOT EXISTS pgcrypto;"
psql -h localhost -U postgres -d rfid_management -f "create-basic-tables.sql"
psql -h localhost -U postgres -d rfid_management -c "\dt"