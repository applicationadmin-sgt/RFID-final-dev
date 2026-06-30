import express from 'express';
import { authenticate } from '../middlewares/auth';
import { requirePermission } from '../middlewares/permissions';
import { ParentController } from '../controllers/parentController';

const router = express.Router();

// Get all parents for a specific student (requires student_data_entry_edit permission)
router.get('/student/:studentId', 
  authenticate,
  requirePermission('ADMISSION', 'student_data_entry_edit'),
  ParentController.getParentsByStudent.bind(ParentController)
);

// Get all parents with pagination and filtering (requires view_logs_work permission)
router.get('/',
  authenticate,
  requirePermission('ADMISSION', 'view_logs_work'),
  ParentController.getParents.bind(ParentController)
);

// Get a specific parent by ID (requires student_data_entry_edit permission)
router.get('/:parentId',
  authenticate,
  requirePermission('ADMISSION', 'student_data_entry_edit'),
  ParentController.getParentById.bind(ParentController)
);

// Create a new parent (requires student_data_entry_edit permission)
router.post('/',
  authenticate,
  requirePermission('ADMISSION', 'student_data_entry_edit'),
  ParentController.createParent.bind(ParentController)
);

// Update a parent (requires student_data_entry_edit permission)
router.put('/:parentId',
  authenticate,
  requirePermission('ADMISSION', 'student_data_entry_edit'),
  ParentController.updateParent.bind(ParentController)
);

// Delete a parent (soft delete - requires student_data_entry_edit permission)
router.delete('/:parentId',
  authenticate,
  requirePermission('ADMISSION', 'student_data_entry_edit'),
  ParentController.deleteParent.bind(ParentController)
);

// Get parent statistics (requires view_analytics permission)
router.get('/stats/summary',
  authenticate,
  requirePermission('ADMISSION', 'view_analytics'),
  ParentController.getParentStats.bind(ParentController)
);

export default router;