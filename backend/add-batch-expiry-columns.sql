-- Add batch start date and expiry date columns to student_details table
ALTER TABLE student_details ADD COLUMN IF NOT EXISTS batch_start_date VARCHAR(16);
ALTER TABLE student_details ADD COLUMN IF NOT EXISTS expiry_date VARCHAR(16);
