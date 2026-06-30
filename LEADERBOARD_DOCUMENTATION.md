# RFID Workflow Leaderboard System

## Overview
A comprehensive leaderboard system to track and rank staff performance across all 5 workflow stages for Students, Faculty, and Staff management.

## System Architecture

### 1. Database Tracking Fields

#### Student Workflow Tracking
- **Data Entry**: Tracked via `created_at` (creator tracking to be implemented)
- **Data Approval**: `data_approved_by` → `user_login.id`
- **Photo Capture**: `photo_captured_by` → `user_login.id`
- **Card Print**: Card table tracking (to be enhanced)
- **Card Issue**: `issued_by` → `user_login.id` in `card` table

#### Migration File
Location: `backend/prisma/migrations/add_workflow_tracking/migration.sql`

Adds tracking fields for:
- `data_entered_by` for student_details
- `printed_by` and `printed_at` for card table
- Similar fields for HR teaching and non-teaching staff

### 2. Backend API Endpoints

#### Base URL
```
/api/analytics/leaderboard/
```

#### Available Endpoints

1. **Student Leaderboard**
   ```
   GET /api/analytics/leaderboard/students
   ```
   Returns leaderboard for student workflow (Admission + Registrar departments)

2. **Faculty Leaderboard**
   ```
   GET /api/analytics/leaderboard/faculty
   ```
   Returns leaderboard for faculty workflow (HR Teaching department)

3. **Staff Leaderboard**
   ```
   GET /api/analytics/leaderboard/staff
   ```
   Returns leaderboard for staff workflow (HR Non-Teaching department)

#### Query Parameters
- `startDate` (optional): Filter by date range start
- `endDate` (optional): Filter by date range end

#### Response Structure
```json
{
  "success": true,
  "data": {
    "dataEntry": [
      {
        "staffId": "uuid",
        "staffName": "John Doe",
        "staffEmail": "john@example.com",
        "empId": "EMP001",
        "count": 150
      }
    ],
    "dataApproval": [...],
    "photoCapture": [...],
    "cardPrint": [...],
    "cardIssue": [...]
  }
}
```

### 3. Frontend Components

#### LeaderboardDashboard Component
Location: `frontend/src/components/Analytics/LeaderboardDashboard.tsx`

Features:
- **3 Category Tabs**: Students, Faculty, Staff
- **5 Workflow Tabs**: Data Entry, Approval, Photo, Print, Issue
- **Medal System**: 
  - 🥇 Gold for #1
  - 🥈 Silver for #2
  - 🥉 Bronze for #3
  - Numbered badges for others
- **Real-time Refresh**: Manual refresh button
- **Responsive Design**: Works on all screen sizes

#### Integration in Analytics Page
Location: `frontend/src/app/analytics/page.tsx`

Added:
- Leaderboard button with trophy icon
- Modal overlay when opened
- Permission-based access control

### 4. Workflow Stages Tracked

#### For All Categories (Students, Faculty, Staff):

1. **Data Entry** 📝
   - Tracks who created/entered the user record
   - Counts total entries per staff member

2. **Data Approval** ✅
   - Tracks who approved the user data
   - Counts total approvals per staff member

3. **Photo Capture** 📸
   - Tracks who captured the user's photo
   - Counts total photos captured per staff member

4. **Card Print** 🖨️
   - Tracks who printed the ID card
   - Counts total cards printed per staff member

5. **Card Issue** 🎫
   - Tracks who issued/handed the card to user
   - Counts total cards issued per staff member

### 5. Access Control

#### Required Permissions
- `Analytics` permission in any department
- `view_analytics` permission
- `department_analytics` permission
- OR Superadmin role

#### Middleware Check
```typescript
const hasPermission = user?.departmentPermissions?.some((d: any) => 
  d.permissions?.Analytics === true ||
  d.permissions?.view_analytics === true ||
  d.permissions?.department_analytics === true
);
```

## Implementation Steps

### Step 1: Run Database Migration
```bash
cd backend
# Run the migration to add tracking fields
npx prisma migrate dev --name add_workflow_tracking
npx prisma generate
```

### Step 2: Restart Backend Server
```bash
cd backend
npm run dev
```

### Step 3: Test Frontend
```bash
cd frontend
npm run dev
```

### Step 4: Access Leaderboard
1. Login as user with Analytics permission
2. Navigate to Analytics page (`/analytics`)
3. Click the "Leaderboard" button (yellow trophy icon)
4. Switch between categories and workflow tabs

## Current Status

### ✅ Implemented
- Backend API endpoints for all 3 leaderboards
- Data Approval tracking (functional)
- Photo Capture tracking (functional)
- Card Issue tracking (functional)
- Frontend leaderboard UI component
- Permission-based access control
- Medal/ranking system
- Real-time refresh capability

### ⚠️ Pending Implementation
- **Data Entry Tracking**: Need to capture `created_by` when records are created
  - Update student creation endpoints to store creator ID
  - Update HR staff creation endpoints to store creator ID
  
- **Card Print Tracking**: Need to capture `printed_by` when cards are printed
  - Update card print endpoints to store printer ID
  - Add `printed_at` timestamp

### 📋 To-Do for Full Functionality

1. **Update Student Creation Endpoint**
   - File: `backend/src/controllers/studentController.ts`
   - Add: `dataEnteredBy: req.user.id` when creating student

2. **Update HR Staff Creation Endpoints**
   - Add tracking for HR teaching staff creation
   - Add tracking for HR non-teaching staff creation

3. **Update Card Print Endpoint**
   - File: `backend/src/controllers/cardController.ts`
   - Add: `printedBy: req.user.id, printedAt: new Date()` when marking as printed

4. **Faculty & Staff Leaderboard Logic**
   - Implement similar queries for HR teaching staff
   - Implement similar queries for HR non-teaching staff

## Usage Examples

### Accessing Leaderboard via API
```javascript
// Fetch student leaderboard
const response = await fetch('/api/analytics/leaderboard/students', {
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});

const data = await response.json();
console.log(data.data.dataApproval); // Top approvers
```

### UI Interaction Flow
1. User clicks "Leaderboard" button
2. Modal opens with default view (Students > Data Approval)
3. User can:
   - Switch category: Students | Faculty | Staff
   - Switch workflow: Data Entry | Approval | Photo | Print | Issue
   - Click Refresh to update data
   - Close modal with X button

## Design Highlights

### Visual Features
- **Gradient Backgrounds**: Blue theme matching app design
- **Medal Colors**:
  - Gold (#FFD700) for 1st place
  - Silver (#C0C0C0) for 2nd place
  - Bronze (#CD7F32) for 3rd place
- **Animated Transitions**: Smooth hover and selection effects
- **Responsive Layout**: Mobile-friendly design

### User Experience
- **Quick Category Switching**: Large, clear buttons
- **Visual Hierarchy**: Top 3 stand out with gradient backgrounds
- **Clear Metrics**: Bold count badges
- **Staff Identification**: Shows name, email, and employee ID
- **Empty States**: Friendly messages when no data available

## Troubleshooting

### No Data Showing
1. Verify database migration ran successfully
2. Check that workflow tracking is being recorded
3. Ensure user has proper permissions
4. Check browser console for API errors

### Permission Denied
1. Verify user has Analytics permission
2. Check `user_department_permission` table
3. Ensure token is valid and not expired

### API Errors
1. Check backend server is running
2. Verify database connection
3. Check Prisma client is generated
4. Review server logs for detailed errors

## Future Enhancements

### Potential Features
- **Time Range Filters**: Date pickers for custom ranges
- **Export to Excel**: Download leaderboard data
- **Performance Metrics**: Average time per task
- **Department Filtering**: Show only specific departments
- **Notifications**: Alert top performers
- **Historical Trends**: Track performance over time
- **Gamification**: Badges and achievements
- **Team Leaderboards**: Compare department teams

## File Structure
```
backend/
├── src/
│   ├── controllers/
│   │   └── analyticsController.ts  (Leaderboard logic)
│   └── routes/
│       └── analytics.ts            (Leaderboard routes)
├── prisma/
│   ├── migrations/
│   │   └── add_workflow_tracking/
│   │       └── migration.sql      (Tracking fields)
│   └── schema.prisma              (Update with new fields)

frontend/
├── src/
│   ├── components/
│   │   └── Analytics/
│   │       └── LeaderboardDashboard.tsx  (UI Component)
│   └── app/
│       └── analytics/
│           └── page.tsx           (Integration)
```

## Support & Documentation
- For bugs: Create issue in project repository
- For enhancements: Submit feature request
- For questions: Contact development team

---

**Last Updated**: January 2, 2026
**Version**: 1.0.0
**Status**: Beta - Core functionality implemented, full tracking pending
