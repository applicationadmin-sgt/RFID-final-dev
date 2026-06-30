-- Create basic tables for RFID management system
-- This script will create the minimum required tables to get the system working

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS citext;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Create enums
DO $$ BEGIN
    CREATE TYPE user_role_enum AS ENUM ('superadmin', 'admin', 'student', 'faculty', 'staff', 'parent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE card_status_enum AS ENUM ('active', 'inactive');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE department_type_enum AS ENUM ('ADMISSION', 'REGISTRAR', 'HR_TEACHING', 'HR_NON_TEACHING');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE program_type_enum AS ENUM ('undergraduate', 'postgraduate', 'diploma', 'certificate');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE section_status_enum AS ENUM ('active', 'inactive', 'archived');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create user_login table
CREATE TABLE IF NOT EXISTS user_login (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uid VARCHAR(32) UNIQUE NOT NULL,
    email CITEXT UNIQUE,
    phone VARCHAR(20),
    profile_image_s3_key TEXT,
    profile_image VARCHAR(64),
    password_hash VARCHAR(255) NOT NULL,
    role user_role_enum NOT NULL,
    status VARCHAR(32) DEFAULT 'active',
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create faculty/school table
CREATE TABLE IF NOT EXISTS faculty_school_list (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    faculty_code VARCHAR(32) UNIQUE NOT NULL,
    faculty_name VARCHAR(256) NOT NULL,
    short_name VARCHAR(64),
    description TEXT,
    established_year INTEGER,
    head_of_faculty UUID REFERENCES user_login(id),
    contact_email VARCHAR(256),
    contact_phone VARCHAR(20),
    address TEXT,
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create department table
CREATE TABLE IF NOT EXISTS department (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    faculty_id UUID NOT NULL REFERENCES faculty_school_list(id) ON DELETE CASCADE,
    department_code VARCHAR(32) UNIQUE NOT NULL,
    department_name VARCHAR(256) NOT NULL,
    department_type department_type_enum NOT NULL,
    short_name VARCHAR(64),
    description TEXT,
    head_of_department UUID REFERENCES user_login(id),
    contact_email VARCHAR(256),
    contact_phone VARCHAR(20),
    office_location VARCHAR(256),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create program table
CREATE TABLE IF NOT EXISTS program (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    department_id UUID NOT NULL REFERENCES department(id) ON DELETE CASCADE,
    program_code VARCHAR(32) UNIQUE NOT NULL,
    program_name VARCHAR(256) NOT NULL,
    program_type program_type_enum NOT NULL,
    short_name VARCHAR(64),
    description TEXT,
    duration_years INTEGER DEFAULT 4,
    duration_semesters INTEGER DEFAULT 8,
    total_credits INTEGER,
    admission_capacity INTEGER DEFAULT 0,
    current_enrollment INTEGER DEFAULT 0,
    program_coordinator UUID REFERENCES user_login(id),
    accreditation_body VARCHAR(128),
    accreditation_status VARCHAR(64),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create section table
CREATE TABLE IF NOT EXISTS section (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID NOT NULL REFERENCES program(id) ON DELETE CASCADE,
    section_code VARCHAR(32) NOT NULL,
    section_name VARCHAR(128) NOT NULL,
    academic_year VARCHAR(16) NOT NULL,
    semester INTEGER NOT NULL,
    batch_year INTEGER NOT NULL,
    capacity INTEGER DEFAULT 60,
    current_strength INTEGER DEFAULT 0,
    class_teacher UUID REFERENCES user_login(id),
    room_number VARCHAR(64),
    timetable_slot VARCHAR(32),
    status section_status_enum DEFAULT 'active',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create student_details table
CREATE TABLE IF NOT EXISTS student_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_login_id UUID UNIQUE REFERENCES user_login(id),
    student_id VARCHAR(64) UNIQUE NOT NULL,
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
    -- Additional fields for student entry system
    registration_no VARCHAR(64) UNIQUE,
    middle_name VARCHAR(128),
    email VARCHAR(256) UNIQUE,
    phone VARCHAR(15) UNIQUE,
    program_id UUID REFERENCES program(id),
    -- Approval workflow fields
    data_entry_status VARCHAR(32) DEFAULT 'pending',
    data_approved_by UUID REFERENCES user_login(id),
    data_approved_at TIMESTAMPTZ,
    approval_comments TEXT,
    photo_capture_allowed BOOLEAN DEFAULT false,
    card_print_allowed BOOLEAN DEFAULT false,
    photo_path VARCHAR(512),
    photo_captured_at TIMESTAMPTZ,
    photo_captured_by UUID REFERENCES user_login(id),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- NOTE: Do not add department_id or faculty_id to student_details table.
-- Always use joins to get department and faculty from program.
-- Example query to fetch all info for a student:
-- SELECT sd.*, p.program_name, d.department_name, f.faculty_name
-- FROM student_details sd
-- JOIN program p ON sd.program_id = p.id
-- JOIN department d ON p.department_id = d.id
-- JOIN faculty_school_list f ON d.faculty_id = f.id
-- WHERE sd.id = '<student_id>';

-- Create employee_details table
CREATE TABLE IF NOT EXISTS employee_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_login_id UUID UNIQUE REFERENCES user_login(id),
    first_name VARCHAR(128) NOT NULL,
    last_name VARCHAR(128),
    display_name VARCHAR(256),
    photo_s3_key TEXT,
    photo VARCHAR(64),
    emp_id VARCHAR(64) UNIQUE,
    department_id UUID REFERENCES department(id),
    designation VARCHAR(128),
    join_date DATE,
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create parent_details table
CREATE TABLE IF NOT EXISTS parent_details (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_login_id UUID UNIQUE REFERENCES user_login(id),
    student_id UUID NOT NULL REFERENCES student_details(id) ON DELETE CASCADE,
    relationship VARCHAR(32) NOT NULL,
    first_name VARCHAR(128) NOT NULL,
    last_name VARCHAR(128),
    display_name VARCHAR(256),
    email VARCHAR(256),
    phone VARCHAR(20),
    occupation VARCHAR(128),
    annual_income DECIMAL(12,2),
    address TEXT,
    is_guardian BOOLEAN DEFAULT false,
    emergency_contact BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_department_permission table
CREATE TABLE IF NOT EXISTS user_department_permission (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES user_login(id) ON DELETE CASCADE,
    department_type department_type_enum NOT NULL,
    permissions JSONB DEFAULT '{}',
    assigned_by UUID REFERENCES user_login(id),
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, department_type)
);

-- Insert superadmin user
INSERT INTO user_login (uid, email, password_hash, role, status) 
VALUES ('12345', 'superadmin@sgtuniversity.org', '$2b$10$8vJ1QX5fY6wG3O4N2Th.Ze9PqKQQ8gH7lJ9vFmRXjTp4E6nKoGy7.', 'superadmin', 'active')
ON CONFLICT (uid) DO NOTHING;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_login_uid ON user_login(uid);
CREATE INDEX IF NOT EXISTS idx_user_login_email ON user_login(email);
CREATE INDEX IF NOT EXISTS idx_student_details_student_id ON student_details(student_id);
CREATE INDEX IF NOT EXISTS idx_student_details_registration_no ON student_details(registration_no);
CREATE INDEX IF NOT EXISTS idx_student_details_email ON student_details(email);
CREATE INDEX IF NOT EXISTS idx_student_details_phone ON student_details(phone);
CREATE INDEX IF NOT EXISTS idx_employee_details_emp_id ON employee_details(emp_id);

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO postgres;