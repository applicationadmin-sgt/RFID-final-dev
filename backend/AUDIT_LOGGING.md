# Audit Logging System Documentation

## Overview

This document describes the centralized audit logging system implemented for the RFID Card Management application. The system provides comprehensive, tamper-resistant logging of all state-changing operations.

## Architecture

### Components

1. **Database Schema** (`prisma/schema.prisma`)
   - Enhanced `AuditLog` model with comprehensive fields for tracking
   - Indexes for efficient querying

2. **Audit Service** (`src/services/auditService.ts`)
   - Centralized singleton service for all audit logging operations
   - Sensitive field masking
   - Helper functions for common audit patterns

3. **Audit Middleware** (`src/middlewares/auditLogger.ts`)
   - Request ID assignment for correlation
   - Automatic audit logging for state-changing HTTP operations

4. **Audit Controller** (`src/controllers/auditController.ts`)
   - API endpoints for viewing audit logs
   - Pagination, filtering, and export functionality

5. **Frontend** (`frontend/src/components/dashboard/AuditLogs.tsx`)
   - Interactive audit log viewer with filtering
   - Detailed view modal for individual logs
   - CSV export functionality (superadmin only)

## Event Schema

Each audit log entry contains:

| Field | Description |
|-------|-------------|
| `id` | Unique identifier (UUID) |
| `actorId` | ID of the user who performed the action |
| `actorRole` | Role of the actor at time of action |
| `actorDepartment` | Department of the actor (if applicable) |
| `eventName` | Domain-agnostic event name (e.g., `user.create`) |
| `action` | Legacy action string for backward compatibility |
| `entityType` | Type of entity affected (e.g., `user`, `student`, `card`) |
| `entityId` | Unique identifier of the affected entity |
| `beforeState` | State before the operation (for updates) |
| `afterState` | State after the operation |
| `ipAddress` | Client IP address |
| `userAgent` | Client user agent string |
| `requestId` | Unique request ID for correlation |
| `serviceName` | Service/module that generated the event |
| `outcome` | Result of operation (`success` or `failure`) |
| `errorMessage` | Error message if outcome is failure |
| `metadata` | Additional context-specific data |
| `createdAt` | UTC timestamp of the event |

## Event Types

### Action Types

| Action | Description |
|--------|-------------|
| `create` | Entity creation |
| `update` | Entity modification |
| `delete` | Entity deletion |
| `approve` | Approval of pending request |
| `reject` | Rejection of pending request |
| `enable` | Activation of entity |
| `disable` | Deactivation of entity |
| `issue` | Card issuance |
| `reissue` | Card reissue |
| `print` | Card printing |
| `login` | User login |
| `logout` | User logout |
| `password_change` | User password change |
| `password_reset` | Admin password reset |
| `permission_grant` | Permission assignment |
| `permission_revoke` | Permission removal |
| `upload` | File/photo upload |
| `capture` | Photo capture |

### Entity Types

| Entity | Description |
|--------|-------------|
| `user` | User accounts |
| `student` | Student records |
| `faculty` | Faculty/teaching staff |
| `staff` | Non-teaching staff |
| `parent` | Parent records |
| `card` | Card records |
| `department` | Department entities |
| `faculty_school` | Faculty/school hierarchy |
| `program` | Academic programs |
| `section` | Class sections |
| `reissue_request` | Card reissue requests |
| `detail_update_request` | Detail update requests |
| `user_permission` | User permissions |
| `department_permission` | Department permissions |

## Sensitive Field Masking

The following fields are automatically masked in audit logs:

### Fully Redacted (replaced with `[REDACTED]`)
- `password`, `passwordHash`, `password_hash`
- `oldPassword`, `newPassword`, `confirmPassword`
- `otp`, `pin`, `secret`
- `token`, `accessToken`, `refreshToken`
- `rfidUid`, `rfid_uid`
- `apiKey`, `api_key`
- `privateKey`, `private_key`
- `creditCard`, `credit_card`
- `ssn`, `socialSecurityNumber`

### Partially Masked (show last 4 characters)
- `phone`
- `email`

## Usage Examples

### Using Helper Functions

```typescript
import { 
  auditCreate, 
  auditUpdate, 
  auditDelete,
  auditApprove,
  auditReject,
  auditStatusChange,
  auditAuth,
  auditUpload
} from '../services/auditService';

// Log entity creation
await auditCreate(req, 'student', student.id, {
  studentId: student.studentId,
  firstName: student.firstName,
  registrationNo: student.registrationNo,
});

// Log entity update with before/after state
await auditUpdate(req, 'user', userId, 
  { role: 'staff', status: 'inactive' },
  { role: 'admin', status: 'active' }
);

// Log approval
await auditApprove(req, 'student', studentId,
  { dataEntryStatus: 'pending' },
  { dataEntryStatus: 'approved' }
);

// Log authentication event
await auditAuth(req, 'login', userId, 'success', undefined, {
  loginMethod: 'email'
});
```

### Using the Audit Service Directly

```typescript
import { auditService } from '../services/auditService';

await auditService.log({
  actor: {
    id: userId,
    role: 'admin',
    department: 'ADMISSION'
  },
  action: 'create',
  entityType: 'student',
  entityId: studentId,
  afterState: { ... },
  context: {
    ipAddress: '192.168.1.1',
    requestId: 'abc-123',
  },
  outcome: 'success'
});
```

## Operations Covered

### Authentication (`authController.ts`)
- ✅ User login (success)
- ✅ User logout
- ✅ Password change

### User Management (`userController.ts`)
- ✅ User creation
- ✅ User update
- ✅ User deletion
- ✅ Status change (enable/disable)
- ✅ Role change
- ✅ Password reset

### Student Management (`studentController.ts`)
- ✅ Student creation
- ✅ Student update
- ✅ Student approval
- ✅ Student rejection
- ✅ Photo upload
- ✅ Card issuance

### Card Operations (`cardController.ts`)
- ✅ Reissue request creation
- ✅ Reissue request approval
- ✅ Reissue request rejection
- ✅ Detail update request creation
- ✅ Detail update request approval
- ✅ Detail update request rejection

### Hierarchy Management (`hierarchyController.ts`)
- ✅ Faculty creation
- ✅ Faculty update
- ✅ Faculty deletion
- ✅ (Department, Program operations follow similar pattern)

### Permission Management (`userPermissionController.ts`)
- ✅ Department assignment
- ✅ Permission update
- ✅ Permission revocation

## Middleware Automatic Logging

The `auditLogger` middleware provides fallback audit logging for:
- All POST, PUT, PATCH, DELETE requests
- Automatic action type detection from URL patterns
- Request body capture (with sensitive field masking)

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DISABLE_AUDIT_LOGGING` | Set to `'true'` to disable audit logging | `false` |

## Database Migration

Run the migration to add enhanced audit log fields:

```bash
cd backend
npx prisma migrate dev --name add_enhanced_audit_log
```

Or apply the SQL directly:

```bash
psql -d your_database -f prisma/migrations/20260107_add_enhanced_audit_log/migration.sql
```

## Querying Audit Logs

### Common Queries

```sql
-- Get all actions by a specific user
SELECT * FROM audit_log 
WHERE actor_id = 'user-uuid' 
ORDER BY created_at DESC;

-- Get all actions on a specific entity
SELECT * FROM audit_log 
WHERE entity_type = 'student' AND entity_id = 'student-uuid'
ORDER BY created_at DESC;

-- Get all approval/rejection actions
SELECT * FROM audit_log 
WHERE event_name LIKE '%.approve' OR event_name LIKE '%.reject'
ORDER BY created_at DESC;

-- Get failed operations
SELECT * FROM audit_log 
WHERE outcome = 'failure'
ORDER BY created_at DESC;

-- Get operations by date range
SELECT * FROM audit_log 
WHERE created_at BETWEEN '2026-01-01' AND '2026-01-31'
ORDER BY created_at DESC;
```

## Security Considerations

1. **Append-Only**: Audit logs should be treated as append-only. Application users should not have DELETE or UPDATE permissions on the `audit_log` table.

2. **Sensitive Data**: All sensitive fields are automatically masked before storage.

3. **Failure Resilience**: Audit logging failures never break primary business operations.

4. **Request Correlation**: Each request gets a unique ID for tracing across services.

## Extending the System

To add audit logging to a new controller:

1. Import the audit service helpers:
   ```typescript
   import { auditCreate, auditUpdate, ... } from '../services/auditService';
   ```

2. Call the appropriate helper after successful operations:
   ```typescript
   await auditCreate(req, 'new_entity', entity.id, entityData);
   ```

3. For custom actions, use the audit service directly:
   ```typescript
   await auditService.log({ ... });
   ```

## Troubleshooting

### Audit logs not being created

1. Check if `DISABLE_AUDIT_LOGGING` is set to `'true'`
2. Check console for `[AuditService]` error messages
3. Verify database connectivity

### Missing request ID

Ensure `requestIdMiddleware` is applied before route handlers in `index.ts`.

### Sensitive data appearing in logs

Add the field name to `SENSITIVE_FIELDS` set in `auditService.ts`.
