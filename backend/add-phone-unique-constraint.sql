-- Add unique constraint for phone number in student_details table
-- This script is for updating existing databases

-- First, check for any duplicate phone numbers
SELECT phone, COUNT(*) as count 
FROM student_details 
WHERE phone IS NOT NULL AND phone != ''
GROUP BY phone 
HAVING COUNT(*) > 1;

-- If there are duplicates, you need to resolve them first before adding the constraint
-- For example, you might want to update duplicate phone numbers or delete duplicate records

-- After resolving duplicates, add the unique constraint
ALTER TABLE student_details ADD CONSTRAINT student_details_phone_key UNIQUE (phone);

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_student_details_phone ON student_details(phone);