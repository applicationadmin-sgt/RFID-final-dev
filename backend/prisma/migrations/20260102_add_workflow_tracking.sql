-- Migration: Add workflow tracking fields for leaderboard
-- Date: 2026-01-02
-- Description: Adds createdBy and printedBy tracking for complete workflow analytics

-- Add data entry tracking (who created the record)
ALTER TABLE student_details 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES user_login(id) ON DELETE SET NULL;

ALTER TABLE employee_details 
ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES user_login(id) ON DELETE SET NULL;

-- Add card print tracking (who printed the card)
ALTER TABLE card 
ADD COLUMN IF NOT EXISTS printed_by UUID REFERENCES user_login(id) ON DELETE SET NULL;

ALTER TABLE card 
ADD COLUMN IF NOT EXISTS printed_at TIMESTAMPTZ(6);

-- Create indexes for query performance
CREATE INDEX IF NOT EXISTS idx_student_details_created_by ON student_details(created_by);
CREATE INDEX IF NOT EXISTS idx_employee_details_created_by ON employee_details(created_by);
CREATE INDEX IF NOT EXISTS idx_card_printed_by ON card(printed_by);
CREATE INDEX IF NOT EXISTS idx_card_printed_at ON card(printed_at);

-- Add comments for documentation
COMMENT ON COLUMN student_details.created_by IS 'User who entered/created the student record';
COMMENT ON COLUMN employee_details.created_by IS 'User who entered/created the employee record';
COMMENT ON COLUMN card.printed_by IS 'User who printed the card';
COMMENT ON COLUMN card.printed_at IS 'Timestamp when card was printed';
