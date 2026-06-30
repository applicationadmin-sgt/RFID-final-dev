import express from 'express';
import { UserPermissionController } from '../controllers/userPermissionController';
import { authenticate, authorize } from '../middlewares/auth';
import { auditLogger } from '../middlewares/auditLogger';
import { UserRole } from '../types';

const router = express.Router();
const userPermissionController = new UserPermissionController();

// Get all users with their permissions (superadmin/admin only)
router.get('/all', authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN), async (req, res) => {
  await userPermissionController.getAllUsersWithPermissions(req as any, res);
});

// Get user's departments and permissions
router.get('/:userId/permissions', authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN), async (req, res) => {
  await userPermissionController.getUserPermissions(req as any, res);
});

// Assign user to department
router.post('/:userId/departments', authenticate, authorize(UserRole.SUPER_ADMIN), auditLogger, async (req, res) => {
  await userPermissionController.assignUserToDepartment(req as any, res);
});

// Update user permissions for a department
router.put('/:userId/departments/:departmentId/permissions', authenticate, authorize(UserRole.SUPER_ADMIN), auditLogger, async (req, res) => {
  await userPermissionController.updateUserPermissions(req as any, res);
});

// Update user departments and permissions (bulk update)
router.put('/update-user-departments', authenticate, authorize(UserRole.SUPER_ADMIN), auditLogger, async (req, res) => {
  await userPermissionController.updateUserDepartments(req as any, res);
});

// Remove user from department
router.delete('/:userId/departments/:departmentId', authenticate, authorize(UserRole.SUPER_ADMIN), auditLogger, async (req, res) => {
  await userPermissionController.removeUserFromDepartment(req as any, res);
});

// Check if user has specific permission
router.get('/:userId/permissions/check', authenticate, async (req, res) => {
  await userPermissionController.checkUserPermission(req as any, res);
});

export default router;
