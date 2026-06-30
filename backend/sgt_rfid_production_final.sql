
-- Final production-ready PostgreSQL schema — SGT University RFID system (master_db)


CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS citext;

SET search_path TO public;

-- Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role_enum') THEN
    CREATE TYPE user_role_enum AS ENUM ('superadmin','admin','student','faculty','staff','parent');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'card_status_enum') THEN
    CREATE TYPE card_status_enum AS ENUM ('active','inactive');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'faculty_type_enum') THEN
    CREATE TYPE faculty_type_enum AS ENUM ('engineering','management','arts','science','medical','law','other');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'program_type_enum') THEN
    CREATE TYPE program_type_enum AS ENUM ('undergraduate','postgraduate','doctoral','diploma','certificate');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'section_status_enum') THEN
    CREATE TYPE section_status_enum AS ENUM ('active','inactive','archived');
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

-- University Structure Tables
DROP TABLE IF EXISTS faculty_school_list CASCADE;
CREATE TABLE faculty_school_list (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  faculty_code VARCHAR(32) UNIQUE NOT NULL,
  faculty_name VARCHAR(256) NOT NULL,
  faculty_type faculty_type_enum NOT NULL,
  short_name VARCHAR(64),
  description TEXT,
  established_year INTEGER,
  head_of_faculty UUID REFERENCES user_login(id) ON DELETE SET NULL,
  contact_email CITEXT,
  contact_phone VARCHAR(20),
  office_location TEXT,
  website_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS department CASCADE;
CREATE TABLE department (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  faculty_id UUID NOT NULL REFERENCES faculty_school_list(id) ON DELETE CASCADE,
  department_code VARCHAR(32) UNIQUE NOT NULL,
  department_name VARCHAR(256) NOT NULL,
  short_name VARCHAR(64),
  description TEXT,
  established_year INTEGER,
  head_of_department UUID REFERENCES user_login(id) ON DELETE SET NULL,
  contact_email CITEXT,
  contact_phone VARCHAR(20),
  office_location TEXT,
  budget_allocation DECIMAL(15,2),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS program CASCADE;
CREATE TABLE program (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  department_id UUID NOT NULL REFERENCES department(id) ON DELETE CASCADE,
  program_code VARCHAR(32) UNIQUE NOT NULL,
  program_name VARCHAR(256) NOT NULL,
  program_type program_type_enum NOT NULL,
  short_name VARCHAR(64),
  description TEXT,
  duration_years INTEGER NOT NULL DEFAULT 4,
  duration_semesters INTEGER NOT NULL DEFAULT 8,
  total_credits INTEGER,
  admission_capacity INTEGER DEFAULT 0,
  current_enrollment INTEGER DEFAULT 0,
  program_coordinator UUID REFERENCES user_login(id) ON DELETE SET NULL,
  accreditation_body VARCHAR(128),
  accreditation_status VARCHAR(64),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS section CASCADE;
CREATE TABLE section (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  program_id UUID NOT NULL REFERENCES program(id) ON DELETE CASCADE,
  section_code VARCHAR(32) NOT NULL,
  section_name VARCHAR(128) NOT NULL,
  academic_year VARCHAR(16) NOT NULL, -- e.g., '2024-2025'
  semester INTEGER NOT NULL, -- 1-8 typically
  batch_year INTEGER NOT NULL, -- admission year
  capacity INTEGER DEFAULT 60,
  current_strength INTEGER DEFAULT 0,
  class_teacher UUID REFERENCES user_login(id) ON DELETE SET NULL,
  room_number VARCHAR(64),
  timetable_slot VARCHAR(32),
  status section_status_enum NOT NULL DEFAULT 'active',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(program_id, section_code, academic_year, semester)
);

DROP TABLE IF EXISTS employee_details CASCADE;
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

CREATE TABLE employee_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_login_id UUID UNIQUE REFERENCES user_login(id) ON DELETE SET NULL,
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128),
  display_name VARCHAR(256),
  photo_s3_key TEXT,
  photo VARCHAR(64),
  emp_id VARCHAR(64) UNIQUE,
  department_id UUID REFERENCES department(id) ON DELETE SET NULL,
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

DROP TABLE IF EXISTS admission_faculty_staff CASCADE;
CREATE TABLE admission_faculty_staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  faculty_code VARCHAR(64),
  subjects JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS registrar_staff_roles CASCADE;
CREATE TABLE registrar_staff_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  is_head BOOLEAN NOT NULL DEFAULT FALSE,
  is_executive BOOLEAN NOT NULL DEFAULT FALSE,
  can_approve_updates BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_executives BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS registrar_staff_details CASCADE;
CREATE TABLE registrar_staff_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  total_card_printed INTEGER DEFAULT 0,
  notes TEXT,
  designation_history JSONB DEFAULT '[]'::jsonb,
  extra JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS registrar_faculty_staff CASCADE;
CREATE TABLE registrar_faculty_staff (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  faculty_code VARCHAR(64),
  appointment_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS hr_teaching_staff_roles CASCADE;
CREATE TABLE hr_teaching_staff_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  is_head BOOLEAN NOT NULL DEFAULT FALSE,
  is_executive BOOLEAN NOT NULL DEFAULT FALSE,
  can_approve_updates BOOLEAN NOT NULL DEFAULT FALSE,
  can_manage_executives BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS hr_non_teaching_staff_roles CASCADE;
CREATE TABLE hr_non_teaching_staff_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  emp_category VARCHAR(64),
  designation_history JSONB DEFAULT '[]'::jsonb,
  extra JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS hr_teaching_staff_details CASCADE;
CREATE TABLE hr_teaching_staff_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  total_card_printed INTEGER DEFAULT 0,
  notes TEXT,
  extra JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS hr_non_teaching_staff_details CASCADE;
CREATE TABLE hr_non_teaching_staff_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id UUID NOT NULL REFERENCES employee_details(id) ON DELETE CASCADE,
  total_card_printed INTEGER DEFAULT 0,
  notes TEXT,
  extra JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Student Management Tables
DROP TABLE IF EXISTS student_details CASCADE;
CREATE TABLE student_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_login_id UUID UNIQUE REFERENCES user_login(id) ON DELETE SET NULL,
  student_id VARCHAR(64) UNIQUE NOT NULL, -- enrollment number
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128),
  display_name VARCHAR(256),
  photo_s3_key TEXT,
  photo VARCHAR(64),
  section_id UUID NOT NULL REFERENCES section(id) ON DELETE CASCADE,
  roll_number VARCHAR(32),
  admission_date DATE,
  graduation_date DATE,
  current_semester INTEGER DEFAULT 1,
  cgpa DECIMAL(4,2),
  attendance_percentage DECIMAL(5,2),
  parent_contact VARCHAR(20),
  emergency_contact VARCHAR(20),
  address TEXT,
  date_of_birth DATE,
  gender VARCHAR(16),
  blood_group VARCHAR(8),
  -- Approval workflow fields
  data_entry_status VARCHAR(32) NOT NULL DEFAULT 'pending', -- pending, approved, rejected
  data_approved_by UUID REFERENCES user_login(id) ON DELETE SET NULL,
  data_approved_at TIMESTAMPTZ,
  approval_notes TEXT,
  photo_capture_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  card_print_allowed BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TABLE IF EXISTS parent_details CASCADE;
CREATE TABLE parent_details (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_login_id UUID UNIQUE REFERENCES user_login(id) ON DELETE SET NULL,
  student_id UUID NOT NULL REFERENCES student_details(id) ON DELETE CASCADE,
  relationship VARCHAR(32) NOT NULL, -- father, mother, guardian
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128),
  occupation VARCHAR(128),
  organization VARCHAR(256),
  phone VARCHAR(20),
  email CITEXT,
  address TEXT,
  is_primary_contact BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- card table (merged with rfid fields)
DROP TABLE IF EXISTS card CASCADE;
CREATE TABLE card (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_holder_type VARCHAR(32) NOT NULL, -- 'employee' or 'student' or 'parent'
  employee_id UUID REFERENCES employee_details(id) ON DELETE CASCADE,
  student_id UUID REFERENCES student_details(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES parent_details(id) ON DELETE CASCADE,
  rfid_uid VARCHAR(128) UNIQUE,     -- physical RFID identifier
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

DROP TABLE IF EXISTS reissue_request CASCADE;
CREATE TABLE reissue_request (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  card_holder_type VARCHAR(32) NOT NULL, -- 'employee' or 'student' or 'parent'
  employee_id UUID REFERENCES employee_details(id) ON DELETE CASCADE,
  student_id UUID REFERENCES student_details(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES parent_details(id) ON DELETE CASCADE,
  old_card_id UUID REFERENCES card(id) ON DELETE SET NULL,
  reason TEXT,
  reason_code VARCHAR(64),
  is_paid BOOLEAN NOT NULL DEFAULT FALSE,
  proof_s3_key TEXT,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  requested_by UUID REFERENCES user_login(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES user_login(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- global change history (captures old & new row snapshots)
DROP TABLE IF EXISTS change_history CASCADE;
CREATE TABLE change_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  table_name TEXT NOT NULL,
  operation CHAR(1) NOT NULL, -- I = insert, U = update, D = delete
  primary_keys JSONB,         -- primary key column(s) and values
  old_data JSONB,             -- snapshot before change (NULL for INSERT)
  new_data JSONB,             -- snapshot after change (NULL for DELETE)
  changed_by UUID REFERENCES user_login(id) ON DELETE SET NULL,
  change_reason TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- trigger function to record changes
CREATE OR REPLACE FUNCTION trg_record_change()
RETURNS TRIGGER AS $$
DECLARE
  pk JSONB;
  old_json JSONB;
  new_json JSONB;
  tbl TEXT := TG_TABLE_NAME;
  op CHAR := SUBSTRING(TG_OP,1,1); -- I/U/D
BEGIN
  IF tbl = 'change_history' OR tbl = 'audit_log' THEN
    RETURN NULL; -- avoid recursion
  END IF;

  -- build primary key map
  pk := '{}'::jsonb;
  -- attempt to capture common PK column 'id' if exists
  BEGIN
    IF (TG_OP = 'INSERT') THEN
      new_json := to_jsonb(NEW);
      pk := jsonb_build_object('id', new_json->>'id');
      INSERT INTO change_history(table_name, operation, primary_keys, old_data, new_data, changed_by, changed_at)
      VALUES (tbl, 'I', pk, NULL, new_json, current_setting('app.current_user', TRUE)::uuid, now());
      RETURN NEW;
    ELSIF (TG_OP = 'UPDATE') THEN
      old_json := to_jsonb(OLD);
      new_json := to_jsonb(NEW);
      pk := jsonb_build_object('id', old_json->>'id');
      INSERT INTO change_history(table_name, operation, primary_keys, old_data, new_data, changed_by, changed_at)
      VALUES (tbl, 'U', pk, old_json, new_json, current_setting('app.current_user', TRUE)::uuid, now());
      RETURN NEW;
    ELSIF (TG_OP = 'DELETE') THEN
      old_json := to_jsonb(OLD);
      pk := jsonb_build_object('id', old_json->>'id');
      INSERT INTO change_history(table_name, operation, primary_keys, old_data, new_data, changed_by, changed_at)
      VALUES (tbl, 'D', pk, old_json, NULL, current_setting('app.current_user', TRUE)::uuid, now());
      RETURN OLD;
    END IF;
  EXCEPTION WHEN others THEN
    -- If something goes wrong, don't block the main transaction; record minimal entry
    INSERT INTO audit_log(action, details, created_at)
    VALUES ('trg_record_change_error', jsonb_build_object('table', tbl, 'error', SQLERRM), now());
    IF TG_OP = 'DELETE' THEN
      RETURN OLD;
    ELSE
      RETURN NEW;
    END IF;
  END;

END;
$$ LANGUAGE plpgsql;

-- Attach triggers to tables to capture changes
DO $$
BEGIN
  -- tables to attach triggers to
  PERFORM 1;
  -- user_login
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_login') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_user_login ON user_login';
    EXECUTE 'CREATE TRIGGER trg_change_user_login AFTER INSERT OR UPDATE OR DELETE ON user_login FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- employee_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'employee_details') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_employee_details ON employee_details';
    EXECUTE 'CREATE TRIGGER trg_change_employee_details AFTER INSERT OR UPDATE OR DELETE ON employee_details FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- admission_staff_roles
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'admission_staff_roles') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_admission_staff_roles ON admission_staff_roles';
    EXECUTE 'CREATE TRIGGER trg_change_admission_staff_roles AFTER INSERT OR UPDATE OR DELETE ON admission_staff_roles FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- admission_staff_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'admission_staff_details') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_admission_staff_details ON admission_staff_details';
    EXECUTE 'CREATE TRIGGER trg_change_admission_staff_details AFTER INSERT OR UPDATE OR DELETE ON admission_staff_details FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- admission_faculty_staff
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'admission_faculty_staff') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_admission_faculty_staff ON admission_faculty_staff';
    EXECUTE 'CREATE TRIGGER trg_change_admission_faculty_staff AFTER INSERT OR UPDATE OR DELETE ON admission_faculty_staff FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- registrar_staff_roles
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'registrar_staff_roles') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_registrar_staff_roles ON registrar_staff_roles';
    EXECUTE 'CREATE TRIGGER trg_change_registrar_staff_roles AFTER INSERT OR UPDATE OR DELETE ON registrar_staff_roles FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- registrar_staff_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'registrar_staff_details') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_registrar_staff_details ON registrar_staff_details';
    EXECUTE 'CREATE TRIGGER trg_change_registrar_staff_details AFTER INSERT OR UPDATE OR DELETE ON registrar_staff_details FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- registrar_faculty_staff
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'registrar_faculty_staff') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_registrar_faculty_staff ON registrar_faculty_staff';
    EXECUTE 'CREATE TRIGGER trg_change_registrar_faculty_staff AFTER INSERT OR UPDATE OR DELETE ON registrar_faculty_staff FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- hr_teaching_staff_roles
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_teaching_staff_roles') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_hr_teaching_staff_roles ON hr_teaching_staff_roles';
    EXECUTE 'CREATE TRIGGER trg_change_hr_teaching_staff_roles AFTER INSERT OR UPDATE OR DELETE ON hr_teaching_staff_roles FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- hr_non_teaching_staff_roles
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_non_teaching_staff_roles') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_hr_non_teaching_staff_roles ON hr_non_teaching_staff_roles';
    EXECUTE 'CREATE TRIGGER trg_change_hr_non_teaching_staff_roles AFTER INSERT OR UPDATE OR DELETE ON hr_non_teaching_staff_roles FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- hr_teaching_staff_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_teaching_staff_details') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_hr_teaching_staff_details ON hr_teaching_staff_details';
    EXECUTE 'CREATE TRIGGER trg_change_hr_teaching_staff_details AFTER INSERT OR UPDATE OR DELETE ON hr_teaching_staff_details FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- hr_non_teaching_staff_details
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'hr_non_teaching_staff_details') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_hr_non_teaching_staff_details ON hr_non_teaching_staff_details';
    EXECUTE 'CREATE TRIGGER trg_change_hr_non_teaching_staff_details AFTER INSERT OR UPDATE OR DELETE ON hr_non_teaching_staff_details FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- card
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'card') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_card ON card';
    EXECUTE 'CREATE TRIGGER trg_change_card AFTER INSERT OR UPDATE OR DELETE ON card FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- reissue_request
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reissue_request') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_reissue_request ON reissue_request';
    EXECUTE 'CREATE TRIGGER trg_change_reissue_request AFTER INSERT OR UPDATE OR DELETE ON reissue_request FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
  -- history
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'history') THEN
    EXECUTE 'DROP TRIGGER IF EXISTS trg_change_history ON history';
    EXECUTE 'CREATE TRIGGER trg_change_history AFTER INSERT OR UPDATE OR DELETE ON history FOR EACH ROW EXECUTE PROCEDURE trg_record_change()';
  END IF;
END$$;

-- Indexes
-- University Structure Indexes
CREATE INDEX IF NOT EXISTS idx_faculty_code ON faculty_school_list(faculty_code);
CREATE INDEX IF NOT EXISTS idx_faculty_type ON faculty_school_list(faculty_type);
CREATE INDEX IF NOT EXISTS idx_department_faculty ON department(faculty_id);
CREATE INDEX IF NOT EXISTS idx_department_code ON department(department_code);
CREATE INDEX IF NOT EXISTS idx_program_department ON program(department_id);
CREATE INDEX IF NOT EXISTS idx_program_code ON program(program_code);
CREATE INDEX IF NOT EXISTS idx_program_type ON program(program_type);
CREATE INDEX IF NOT EXISTS idx_section_program ON section(program_id);
CREATE INDEX IF NOT EXISTS idx_section_academic_year ON section(academic_year, semester);
CREATE INDEX IF NOT EXISTS idx_section_batch ON section(batch_year);

-- Employee and Student Indexes
CREATE INDEX IF NOT EXISTS idx_employee_department ON employee_details(department_id);
CREATE INDEX IF NOT EXISTS idx_student_section ON student_details(section_id);
CREATE INDEX IF NOT EXISTS idx_student_id ON student_details(student_id);
CREATE INDEX IF NOT EXISTS idx_parent_student ON parent_details(student_id);

-- User and Card Indexes
CREATE INDEX IF NOT EXISTS idx_user_uid ON user_login(uid);
CREATE INDEX IF NOT EXISTS idx_card_employee ON card(employee_id);
CREATE INDEX IF NOT EXISTS idx_card_student ON card(student_id);
CREATE INDEX IF NOT EXISTS idx_card_parent ON card(parent_id);
CREATE INDEX IF NOT EXISTS idx_card_holder_type ON card(card_holder_type);
CREATE INDEX IF NOT EXISTS idx_reissue_employee ON reissue_request(employee_id);
CREATE INDEX IF NOT EXISTS idx_reissue_student ON reissue_request(student_id);
CREATE INDEX IF NOT EXISTS idx_reissue_parent ON reissue_request(parent_id);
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
  -- Core tables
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
  
  -- University structure tables
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_faculty_school_list') THEN
    CREATE TRIGGER set_updated_at_faculty_school_list BEFORE UPDATE ON faculty_school_list
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_department') THEN
    CREATE TRIGGER set_updated_at_department BEFORE UPDATE ON department
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_program') THEN
    CREATE TRIGGER set_updated_at_program BEFORE UPDATE ON program
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_section') THEN
    CREATE TRIGGER set_updated_at_section BEFORE UPDATE ON section
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_student_details') THEN
    CREATE TRIGGER set_updated_at_student_details BEFORE UPDATE ON student_details
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'set_updated_at_parent_details') THEN
    CREATE TRIGGER set_updated_at_parent_details BEFORE UPDATE ON parent_details
    FOR EACH ROW EXECUTE PROCEDURE set_updated_at_column();
  END IF;
END$$;

-- Final note: set session variable before mutating data to capture 'changed_by': => ye query hai
    -- set the session variable for this connection
    -- await client.query('SET app.current_user = $1', [userId]);
-- SET app.current_user = '<user-uuid>';

