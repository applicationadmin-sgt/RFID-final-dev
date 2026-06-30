# Phone Uniqueness and UI Updates

## Summary of Changes

The following changes implement phone number uniqueness constraints and improve CSV template/preview labels as requested.

## 1. Database Changes

### File: `backend/create-basic-tables.sql`
- Added `UNIQUE` constraint to `phone` column in `student_details` table
- Added index for phone number for better performance

### File: `backend/add-phone-unique-constraint.sql` (NEW)
- SQL script to add unique constraint to existing databases
- Includes check for existing duplicates

## 2. Backend API Changes

### File: `backend/src/controllers/studentController.ts`

**Student Creation (`createStudent`)**
- Added duplicate check for phone numbers
- Updated error message to be specific: "Phone number already exists"
- Updated email error message to be specific: "Email already exists"

**Bulk Upload (`createBulkStudents`)**  
- Added duplicate check for phone numbers
- Updated error messages to be specific for both email and phone

**Update Student (`updateStudent`)**
- Added duplicate check for phone numbers (excluding current student)
- Updated error messages to be specific for both email and phone

### File: `backend/src/controllers/cardController.ts`

**Detail Update Requests (`createDetailUpdateRequest`)**
- Added validation for duplicate email and phone when students request updates
- Checks only apply when email or phone is being changed
- Returns specific error messages

## 3. Frontend Changes

### File: `frontend/src/components/dashboard/StudentEntry.tsx`
- Updated error handling to show specific backend error messages
- Removed generic "Registration number or email already exists" message
- Now shows exact error from backend (e.g., "Phone number already exists")

### File: `frontend/src/components/dashboard/BulkUpload.tsx`

**CSV Template Updates**
- Changed "Faculty Code" to "Faculty/School Code" in template generation
- Updated all sheet references to use new label

**Preview/Review Table**
- Changed table headers from "Faculty", "Department", "Program" 
- To "Faculty/School Code", "Department Code", "Program Code"

## 4. Error Messages

All duplicate validation now returns specific error messages:

- **Email duplicates**: "Email already exists"
- **Phone duplicates**: "Phone number already exists"  
- **Registration duplicates**: "Registration number already exists"

## 5. API Endpoints Affected

- `POST /api/students` - Student creation
- `POST /api/students/bulk` - Bulk upload
- `PUT /api/students/:id` - Student updates
- `POST /card-management/detail-update-request` - Student detail update requests

## 6. Database Migration

For existing databases, run:
```sql
-- Check for duplicates first
SELECT phone, COUNT(*) as count 
FROM student_details 
WHERE phone IS NOT NULL AND phone != ''
GROUP BY phone 
HAVING COUNT(*) > 1;

-- Add constraint (after resolving any duplicates)
ALTER TABLE student_details ADD CONSTRAINT student_details_phone_key UNIQUE (phone);
```

## 7. Testing

Test scenarios to verify:
- ✅ Creating student with duplicate phone fails with "Phone number already exists"  
- ✅ Creating student with duplicate email fails with "Email already exists"
- ✅ Bulk upload shows specific error messages for each duplicate
- ✅ Student detail update requests validate duplicates
- ✅ CSV template shows "Faculty/School Code" 
- ✅ CSV preview shows proper column headers

## 8. Benefits

1. **Better UX**: Users get specific error messages instead of generic ones
2. **Data Integrity**: Phone numbers are now unique like email and registration numbers
3. **Clearer Labels**: CSV template uses "Faculty/School Code" which better reflects the data
4. **Complete Validation**: All student creation/update paths now validate duplicates