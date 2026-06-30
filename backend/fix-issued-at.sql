-- Fix issuedAt for cards that are printed but not actually issued
-- This script sets issuedAt to NULL for all printed cards
-- The cards should only have issuedAt set when they are actually issued to the holder

UPDATE card
SET issued_at = NULL, 
    issued_by = NULL
WHERE is_printed = true 
  AND issued_at IS NOT NULL;

-- Verify the fix
SELECT 
  card_holder_type,
  COUNT(*) as total_cards,
  SUM(CASE WHEN is_printed THEN 1 ELSE 0 END) as printed_cards,
  SUM(CASE WHEN issued_at IS NOT NULL THEN 1 ELSE 0 END) as issued_cards,
  SUM(CASE WHEN is_printed = true AND issued_at IS NULL THEN 1 ELSE 0 END) as ready_for_issue
FROM card
GROUP BY card_holder_type;
