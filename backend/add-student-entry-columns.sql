-- Add missing columns to existing student_details table for student entry system
ALTER TABLE student_details 
ADD COLUMN IF NOT EXISTS registration_no VARCHAR(64),
ADD COLUMN IF NOT EXISTS middle_name VARCHAR(128),
ADD COLUMN IF NOT EXISTS email VARCHAR(256),
ADD COLUMN IF NOT EXISTS phone VARCHAR(15),
ADD COLUMN IF NOT EXISTS program_id UUID,
ADD COLUMN IF NOT EXISTS status VARCHAR(32) DEFAULT 'PENDING',
ADD COLUMN IF NOT EXISTS approved_by UUID,
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS rejected_by UUID,
ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
ADD COLUMN IF NOT EXISTS created_by UUID,
ADD COLUMN IF NOT EXISTS updated_by UUID;

-- Add username and other fields to user_login table for student accounts
ALTER TABLE user_login 
ADD COLUMN IF NOT EXISTS username VARCHAR(256),
ADD COLUMN IF NOT EXISTS password VARCHAR(256),
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS student_id UUID,
ADD COLUMN IF NOT EXISTS parent_id UUID,
ADD COLUMN IF NOT EXISTS created_by UUID,
ADD COLUMN IF NOT EXISTS updated_by UUID;

-- Make uid nullable since students will use username/email
ALTER TABLE user_login ALTER COLUMN uid DROP NOT NULL;

-- Add unique constraints
ALTER TABLE student_details ADD CONSTRAINT IF NOT EXISTS student_details_registration_no_key UNIQUE (registration_no);
ALTER TABLE student_details ADD CONSTRAINT IF NOT EXISTS student_details_email_key UNIQUE (email);
ALTER TABLE user_login ADD CONSTRAINT IF NOT EXISTS user_login_username_key UNIQUE (username);

-- Add foreign key constraints
ALTER TABLE student_details ADD CONSTRAINT IF NOT EXISTS student_details_program_id_fkey 
    FOREIGN KEY (program_id) REFERENCES program(id) ON DELETE CASCADE;

ALTER TABLE user_login ADD CONSTRAINT IF NOT EXISTS user_login_student_id_fkey 
    FOREIGN KEY (student_id) REFERENCES student_details(id) ON DELETE SET NULL;