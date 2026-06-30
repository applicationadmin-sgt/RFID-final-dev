-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "citext";

-- Create enum types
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
    CREATE TYPE reissue_reason_enum AS ENUM ('lost', 'damaged', 'stolen', 'defective', 'other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE reissue_request_status_enum AS ENUM ('pending', 'approved', 'rejected', 'completed');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE department_enum AS ENUM ('ADMISSION', 'REGISTRAR', 'HR_TEACHING', 'HR_NON_TEACHING');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;