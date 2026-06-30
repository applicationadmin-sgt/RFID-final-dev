# Quick Implementation Guide: Complete Workflow Tracking

## What's Already Working ✅
- Data Approval tracking (via `dataApprovedById`)
- Photo Capture tracking (via `photoCapturedBy`)
- Card Issue tracking (via `issuedById`)
- Leaderboard UI and API endpoints

## What Needs Implementation ⚠️

### 1. Data Entry Tracking

#### Update Student Creation
**File**: `backend/src/controllers/studentController.ts`

Find the `createStudent` method and add tracking:

```typescript
// In createStudent method, when creating the student record:
const newStudent = await prisma.studentDetails.create({
  data: {
    // ... existing fields ...
    dataEnteredBy: req.user.id,  // ADD THIS LINE
    // ... rest of fields ...
  }
});
```

#### Update Schema
**File**: `backend/prisma/schema.prisma`

Add to `StudentDetails` model:

```prisma
model StudentDetails {
  // ... existing fields ...
  dataEnteredBy      String?   @map("data_entered_by") @db.Uuid
  // ... existing fields ...
  
  // In Relations section, add:
  enteredBy          UserLogin? @relation("DataEnteredBy", fields: [dataEnteredBy], references: [id], onDelete: SetNull)
}
```

Add to `UserLogin` model relations:

```prisma
model UserLogin {
  // ... existing relations ...
  enteredStudents    StudentDetails[] @relation("DataEnteredBy")
}
```

### 2. Card Print Tracking

#### Update Card Print Endpoint
**File**: `backend/src/controllers/cardController.ts`

When marking a card as printed:

```typescript
// When setting isPrinted = true
await prisma.card.update({
  where: { id: cardId },
  data: {
    isPrinted: true,
    printedBy: req.user.id,      // ADD THIS
    printedAt: new Date(),       // ADD THIS
  }
});
```

#### Update Schema
**File**: `backend/prisma/schema.prisma`

Add to `Card` model:

```prisma
model Card {
  // ... existing fields ...
  printedBy         String?        @map("printed_by") @db.Uuid
  printedAt         DateTime?      @map("printed_at") @db.Timestamptz(6)
  // ... existing fields ...
  
  // In Relations section, add:
  printedByUser     UserLogin?     @relation("PrintedBy", fields: [printedBy], references: [id], onDelete: SetNull)
}
```

Add to `UserLogin` model relations:

```prisma
model UserLogin {
  // ... existing relations ...
  cardsPrinted      Card[]         @relation("PrintedBy")
}
```

### 3. Update Leaderboard Queries

#### Data Entry Query
**File**: `backend/src/controllers/analyticsController.ts`

Replace the placeholder in `getStudentLeaderboard`:

```typescript
// Replace the current dataEntryLeaderboard query with:
const dataEntryLeaderboard = await prisma.studentDetails.groupBy({
  by: ['dataEnteredBy'],
  where: {
    dataEnteredBy: { not: null },
    createdAt: dateFilter.createdAt || undefined
  },
  _count: { id: true },
  orderBy: { _count: { id: 'desc' } },
  take: 20
});

// Get user details
const entryUserIds = dataEntryLeaderboard
  .map(item => item.dataEnteredBy)
  .filter((id): id is string => id !== null);

const entryUsers = await prisma.userLogin.findMany({
  where: { id: { in: entryUserIds } },
  include: {
    employeeDetails: {
      select: {
        firstName: true,
        lastName: true,
        empId: true
      }
    }
  }
});

const dataEntryFormatted = dataEntryLeaderboard.map(item => {
  const user = entryUsers.find(u => u.id === item.dataEnteredBy);
  return {
    staffId: item.dataEnteredBy,
    staffName: user?.employeeDetails
      ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
      : user?.email || 'Unknown',
    staffEmail: user?.email,
    empId: user?.employeeDetails?.empId,
    count: item._count.id
  };
});

// Update the response to use dataEntryFormatted instead of []
```

#### Card Print Query
Replace the raw SQL query with proper Prisma query:

```typescript
// Replace the cardPrintLeaderboard query with:
const cardPrintLeaderboard = await prisma.card.groupBy({
  by: ['printedBy'],
  where: {
    printedBy: { not: null },
    studentId: { not: null },
    printedAt: dateFilter.createdAt || undefined
  },
  _count: { id: true },
  orderBy: { _count: { id: 'desc' } },
  take: 20
});

// Get user details (similar to above)
const printUserIds = cardPrintLeaderboard
  .map(item => item.printedBy)
  .filter((id): id is string => id !== null);

const printUsers = await prisma.userLogin.findMany({
  where: { id: { in: printUserIds } },
  include: {
    employeeDetails: {
      select: {
        firstName: true,
        lastName: true,
        empId: true
      }
    }
  }
});

const cardPrintFormatted = cardPrintLeaderboard.map(item => {
  const user = printUsers.find(u => u.id === item.printedBy);
  return {
    staffId: item.printedBy,
    staffName: user?.employeeDetails
      ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
      : user?.email || 'Unknown',
    staffEmail: user?.email,
    empId: user?.employeeDetails?.empId,
    count: item._count.id
  };
});
```

## Step-by-Step Implementation Process

### Step 1: Run Migration
```bash
cd backend
psql -U your_username -d rfid_db -f prisma/migrations/add_workflow_tracking/migration.sql
```

Or use Prisma:
```bash
npx prisma migrate deploy
```

### Step 2: Update Prisma Schema
1. Add fields to models as shown above
2. Add relations to UserLogin
3. Run: `npx prisma generate`

### Step 3: Update Controllers
1. Update `studentController.ts` to track data entry
2. Update `cardController.ts` to track card printing
3. Update `analyticsController.ts` to query the new fields

### Step 4: Restart Backend
```bash
npm run dev
```

### Step 5: Test
1. Create a new student → Check `data_entered_by` is set
2. Approve student → Check `data_approved_by` is set
3. Capture photo → Check `photo_captured_by` is set
4. Print card → Check `printed_by` and `printed_at` are set
5. Issue card → Check `issued_by` is set
6. Check leaderboard → All 5 tabs should show data

## Testing Checklist

- [ ] Database migration successful
- [ ] Prisma schema updated and generated
- [ ] Student creation records creator ID
- [ ] Card printing records printer ID and timestamp
- [ ] Leaderboard API returns data for all 5 workflows
- [ ] Frontend displays leaderboards correctly
- [ ] Top 3 users show medal icons
- [ ] Counts are accurate
- [ ] Refresh button works
- [ ] All 3 categories work (Students/Faculty/Staff)

## Common Issues & Fixes

### Issue: "Column does not exist"
**Fix**: Run the migration SQL script

### Issue: "Relation not found"
**Fix**: Update both sides of the relation in schema, then run `npx prisma generate`

### Issue: "req.user is undefined"
**Fix**: Ensure authentication middleware is running and attaching user to request

### Issue: "Leaderboard shows no data"
**Fix**: 
1. Check if tracking fields are being populated in database
2. Verify date filters aren't too restrictive
3. Check that users have actually performed the actions

## Quick SQL Verification Queries

```sql
-- Check if tracking fields exist
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'student_details' 
AND column_name IN ('data_entered_by', 'data_approved_by', 'photo_captured_by');

-- Check if data is being tracked
SELECT 
  COUNT(*) as total,
  COUNT(data_entered_by) as with_entry_tracking,
  COUNT(data_approved_by) as with_approval_tracking,
  COUNT(photo_captured_by) as with_photo_tracking
FROM student_details;

-- Check card tracking
SELECT 
  COUNT(*) as total,
  COUNT(printed_by) as with_print_tracking,
  COUNT(issued_by) as with_issue_tracking
FROM card
WHERE student_id IS NOT NULL;

-- View top data entry staff
SELECT 
  ul.email,
  ed.first_name,
  ed.last_name,
  COUNT(sd.id) as student_count
FROM student_details sd
INNER JOIN user_login ul ON sd.data_entered_by = ul.id
LEFT JOIN employee_details ed ON ed.user_login_id = ul.id
GROUP BY ul.id, ul.email, ed.first_name, ed.last_name
ORDER BY student_count DESC
LIMIT 10;
```

## Need Help?

If you encounter issues:
1. Check backend logs for errors
2. Check browser console for frontend errors
3. Verify database schema matches Prisma schema
4. Ensure all migrations are applied
5. Check that user authentication is working properly

---

**Estimated Implementation Time**: 2-3 hours
**Difficulty**: Medium
**Priority**: High (required for full leaderboard functionality)
