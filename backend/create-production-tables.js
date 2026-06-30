const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: 'localhost',
  user: 'postgres',
  password: 'pawans',
  database: 'rfid_management',
  port: 5432,
});

const productionSQL = `
-- Final production-ready PostgreSQL schema — SGT University RFID system

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS citext;

SET search_path TO public;

-- Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
    CREATE TYPE user_role_enum AS ENUM ('superadmin','admin','head','executive','student','faculty','staff','parent');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'card_status_enum') THEN
    CREATE TYPE card_status_enum AS ENUM ('active','inactive');
  END IF;
END$$;

DROP TABLE IF EXISTS user_login CASCADE;
CREATE TABLE user_login (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  uid VARCHAR(32) UNIQUE NOT NULL,
  email CITEXT UNIQUE,
  phone VARCHAR(20),
  profile_image_s3_key TEXT,
  profile_image VARCHAR(64),
  password_hash TEXT NOT NULL,
  role user_role_enum NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'active',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- core tables
DROP TABLE IF EXISTS audit_log CASCADE;
CREATE TABLE audit_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID REFERENCES user_login(id) ON DELETE SET NULL,
  action VARCHAR(256) NOT NULL,
  target_table VARCHAR(128),
  target_id UUID,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

DROP TABLE IF EXISTS employee_details CASCADE;
CREATE TABLE employee_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_login_id UUID UNIQUE REFERENCES user_login(id) ON DELETE SET NULL,
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128),
  display_name VARCHAR(256),
  photo_s3_key TEXT,
  photo VARCHAR(64),
  emp_id VARCHAR(64) UNIQUE,
  department VARCHAR(64),
  designation VARCHAR(128),
  join_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- department tables
DROP TABLE IF EXISTS admission_staff_roles CASCADE;
CREATE TABLE admission_staff_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  is_head BOOLEAN NOT NULL DEFAULT FALSE,
  is_executive BOOLEAN NOT NULL DEFAULT FALSE,
  can_create_profiles BOOLEAN NOT NULL DEFAULT FALSE,
  can_print BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS admission_staff_details CASCADE;
CREATE TABLE admission_staff_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  total_card_printed INTEGER DEFAULT 0,
  notes TEXT,
  designation_history JSONB DEFAULT '[]'::jsonb,
  extra JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- card table (merged with rfid fields)
DROP TABLE IF EXISTS card CASCADE;
CREATE TABLE card (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_holder_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  rfid_uid VARCHAR(128) UNIQUE,
  rfid_approved BOOLEAN NOT NULL DEFAULT FALSE,
  rfid_reissue BOOLEAN NOT NULL DEFAULT FALSE,
  rfid_reissue_count INTEGER NOT NULL DEFAULT 0,
  rfid_updatedetail BOOLEAN NOT NULL DEFAULT FALSE,
  rfid_image VARCHAR(64),
  rfid_issue_images VARCHAR(64),
  latest_image_s3_key TEXT,
  photo_s3_key TEXT,
  photo VARCHAR(64),
  template_color_code VARCHAR(32),
  issued_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  status card_status_enum NOT NULL DEFAULT 'active',
  issued_by UUID REFERENCES user_login(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- global change history
DROP TABLE IF EXISTS change_history CASCADE;
CREATE TABLE change_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_name TEXT NOT NULL,
  operation CHAR(1) NOT NULL,
  primary_keys JSONB,
  old_data JSONB,
  new_data JSONB,
  changed_by UUID REFERENCES user_login(id) ON DELETE SET NULL,
  change_reason TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_employee_department ON employee_details(department);
CREATE INDEX IF NOT EXISTS idx_user_uid ON user_login(uid);
CREATE INDEX IF NOT EXISTS idx_card_holder ON card(card_holder_id);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_change_history_table_ts ON change_history(table_name, changed_at);

-- set_updated_at trigger
CREATE OR REPLACE FUNCTION set_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_user_login') THEN
    CREATE TRIGGER set_updated_at_user_login BEFORE UPDATE ON user_login
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_employee_details') THEN
    CREATE TRIGGER set_updated_at_employee_details BEFORE UPDATE ON employee_details
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_card') THEN
    CREATE TRIGGER set_updated_at_card BEFORE UPDATE ON card
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
END$$;
`;

async function createTables() {
  try {
    console.log('🔄 Connecting to PostgreSQL database...');
    await client.connect();
    console.log('✅ Connected to database successfully');

    console.log('🔄 Executing production schema...');
    await client.query(productionSQL);
    console.log('✅ Production schema executed successfully');

    // Verify tables were created
    console.log('🔄 Verifying tables...');
    const result = await client.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename");
    console.log('✅ Tables created:');
    result.rows.forEach(row => {
      console.log(`   - ${row.tablename}`);
    });

    // Create superadmin user if not exists
    console.log('🔄 Creating superadmin user...');
    const bcrypt = require('bcryptjs');
    const passwordHash = await bcrypt.hash('12345', 12);
    
    try {
      await client.query(`
        INSERT INTO user_login (uid, password_hash, role, status)
        VALUES ('12345', $1, 'superadmin', 'active')
        ON CONFLICT (uid) DO NOTHING
      `, [passwordHash]);
      console.log('✅ Superadmin user created/verified');
    } catch (err) {
      console.log('ℹ️ Superadmin user already exists or created');
    }

    console.log('🎉 Database setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Error setting up database:', error);
    console.error('Error details:', error.message);
  } finally {
    await client.end();
  }
}

createTables();