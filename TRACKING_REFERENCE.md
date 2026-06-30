# Quick Reference: Populating Tracking Fields

## When Creating a Student (StudentController)

```typescript
// In createStudent method
const newStudent = await prisma.studentDetails.create({
  data: {
    // ... all your existing fields ...
    createdBy: req.user.id,  // ADD THIS - tracks who entered the data
    // ... rest of fields ...
  }
});
```

## When Approving Student Data (StudentController)

```typescript
// In approveStudent method
await prisma.studentDetails.update({
  where: { id: studentId },
  data: {
    dataEntryStatus: 'approved',
    dataApprovedById: req.user.id,  // Already exists
    dataApprovedAt: new Date(),     // Already exists
  }
});
```

## When Capturing Photo (PhotoController or StudentController)

```typescript
// When photo is captured
await prisma.studentDetails.update({
  where: { id: studentId },
  data: {
    photoPath: uploadedPhotoPath,
    photoCapturedBy: req.user.id,    // Already exists
    photoCapturedAt: new Date(),     // Already exists
  }
});
```

## When Printing Card (CardController)

```typescript
// In printCard or markAsPrinted method
await prisma.card.update({
  where: { id: cardId },
  data: {
    isPrinted: true,
    printedBy: req.user.id,    // NEW FIELD - tracks who printed
    printedAt: new Date(),     // NEW FIELD - tracks when printed
  }
});
```

## When Issuing Card (CardController)

```typescript
// In issueCard method
await prisma.card.update({
  where: { id: cardId },
  data: {
    issuedAt: new Date(),
    issuedById: req.user.id,   // Already exists - tracks who issued
  }
});
```

## Testing the Leaderboard

1. **Test Data Entry**:
   - Create a few students using different staff accounts
   - Check: `/api/analytics/leaderboard/students` → dataEntry section

2. **Test Data Approval**:
   - Approve students using different staff accounts
   - Check: dataApproval section

3. **Test Photo Capture**:
   - Capture photos for students using different accounts
   - Check: photoCapture section

4. **Test Card Print**:
   - Print cards using different staff accounts
   - Check: cardPrint section

5. **Test Card Issue**:
   - Issue cards using different staff accounts
   - Check: cardIssue section

## SQL Verification

```sql
-- Check if fields are populated
SELECT 
  COUNT(*) as total_students,
  COUNT(created_by) as with_creator,
  COUNT(data_approved_by) as with_approver,
  COUNT(photo_captured_by) as with_photo_capturer
FROM student_details;

-- Check card tracking
SELECT 
  COUNT(*) as total_cards,
  COUNT(printed_by) as with_printer,
  COUNT(issued_by) as with_issuer
FROM card
WHERE student_id IS NOT NULL;

-- View top performers
SELECT 
  ul.email,
  ed.first_name,
  ed.last_name,
  COUNT(sd.id) as students_created
FROM student_details sd
INNER JOIN user_login ul ON sd.created_by = ul.id
LEFT JOIN employee_details ed ON ed.user_login_id = ul.id
GROUP BY ul.id, ul.email, ed.first_name, ed.last_name
ORDER BY students_created DESC
LIMIT 10;
```
