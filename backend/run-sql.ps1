$env:PGPASSWORD = "postgres"
psql -h localhost -U postgres -d rfid_management -f "create-basic-tables.sql"