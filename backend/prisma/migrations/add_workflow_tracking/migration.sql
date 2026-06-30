-- Add tracking fields for data entry and card printing

-- Add data entry tracking to student_details
ALTER TABLE student_details 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES user_login(id) ON DELETE SET NULL;

-- Add data entry tracking to employee_details
ALTER TABLE employee_details 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES user_login(id) ON DELETE SET NULL;

-- Add card print tracking to card table
ALTER TABLE card 
ADD COLUMN IF NOT EXISTS printed_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS printed_at timestamptz;

-- Add indices for performance
CREATE INDEX IF NOT EXISTS idx_student_details_created_by ON student_details(created_by);
CREATE INDEX IF NOT EXISTS idx_employee_details_created_by ON employee_details(created_by);
CREATE INDEX IF NOT EXISTS idx_student_details_data_approved_by ON student_details(data_approved_by);
CREATE INDEX IF NOT EXISTS idx_student_details_photo_captured_by ON student_details(photo_captured_by);
CREATE INDEX IF NOT EXISTS idx_card_printed_by ON card(printed_by);
CREATE INDEX IF NOT EXISTS idx_card_issued_by ON card(issued_by);

-- Add similar tracking for HR teaching staff
ALTER TABLE hr_teaching_staff_details 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS data_approved_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS data_approved_at timestamptz,
ADD COLUMN IF NOT EXISTS photo_captured_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS photo_captured_at timestamptz;

-- Add similar tracking for HR non-teaching staff
ALTER TABLE hr_non_teaching_staff_details 
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS data_approved_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS data_approved_at timestamptz,
ADD COLUMN IF NOT EXISTS photo_captured_by uuid REFERENCES user_login(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS photo_captured_at timestamptz;

-- Add indices for HR staff tables
CREATE INDEX IF NOT EXISTS idx_hr_teaching_created_by ON hr_teaching_staff_details(created_by);
CREATE INDEX IF NOT EXISTS idx_hr_teaching_data_approved_by ON hr_teaching_staff_details(data_approved_by);
CREATE INDEX IF NOT EXISTS idx_hr_teaching_photo_captured_by ON hr_teaching_staff_details(photo_captured_by);

CREATE INDEX IF NOT EXISTS idx_hr_non_teaching_created_by ON hr_non_teaching_staff_details(created_by);
CREATE INDEX IF NOT EXISTS idx_hr_non_teaching_data_approved_by ON hr_non_teaching_staff_details(data_approved_by);
CREATE INDEX IF NOT EXISTS idx_hr_non_teaching_photo_captured_by ON hr_non_teaching_staff_details(photo_captured_by);
