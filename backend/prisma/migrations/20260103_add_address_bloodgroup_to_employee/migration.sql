-- Add address and blood_group columns to employee_details table
ALTER TABLE "employee_details" 
ADD COLUMN IF NOT EXISTS "address" TEXT,
ADD COLUMN IF NOT EXISTS "blood_group" VARCHAR(8);

-- Add comment for documentation
COMMENT ON COLUMN "employee_details"."address" IS 'Full address of the employee/faculty member';
COMMENT ON COLUMN "employee_details"."blood_group" IS 'Blood group (A+, A-, B+, B-, AB+, AB-, O+, O-)';
