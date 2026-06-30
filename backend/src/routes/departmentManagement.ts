import express from 'express';
import { authenticate } from '../middlewares/auth';
import { auditLogger } from '../middlewares/auditLogger';
import { DepartmentController } from '../controllers/departmentController';

const router = express.Router();
const departmentController = new DepartmentController();

// Get all departments with their permissions structure
router.get('/departments', authenticate, departmentController.getDepartments.bind(departmentController));

// Get user's department assignments
router.get('/user/:userId/departments', authenticate, departmentController.getUserDepartments.bind(departmentController));

// Assign departments and permissions to a user
router.post('/user/:userId/departments', authenticate, auditLogger, departmentController.assignUserDepartments.bind(departmentController));

// Remove department assignment from a user
router.delete('/user/:userId/departments/:department', authenticate, auditLogger, departmentController.removeDepartmentAssignment.bind(departmentController));

// Get current user's department assignments (for dashboard)
router.get('/my-departments', authenticate, departmentController.getMyDepartments.bind(departmentController));

export default router;