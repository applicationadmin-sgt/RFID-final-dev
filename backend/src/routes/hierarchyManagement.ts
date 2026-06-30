import { Router } from 'express';
import { authenticate } from '../middlewares/auth';
import { HierarchyController } from '../controllers/hierarchyController';

const router = Router();
const hierarchyController = new HierarchyController();

/**
 * FACULTY MANAGEMENT ENDPOINTS
 */

// Public endpoint to get faculties for student entry (no permission required for reading)
// Get simple faculties list for student entry (non-admin)
router.get('/faculties/simple', authenticate, hierarchyController.getSimpleFaculties.bind(hierarchyController));

// Get all faculties with departments and programs count (admin only)
router.get('/faculties', authenticate, hierarchyController.getFaculties.bind(hierarchyController));

// Get faculty by ID with full details
router.get('/faculties/:id', authenticate, hierarchyController.getFacultyById.bind(hierarchyController));

// Create new faculty
router.post('/faculties', authenticate, hierarchyController.createFaculty.bind(hierarchyController));

// Update faculty
router.put('/faculties/:id', authenticate, hierarchyController.updateFaculty.bind(hierarchyController));

// Delete faculty
router.delete('/faculties/:id', authenticate, hierarchyController.deleteFaculty.bind(hierarchyController));

/**
 * DEPARTMENT MANAGEMENT ENDPOINTS
 */

// Public endpoint to get departments for a faculty (for student entry) - make readable by all authenticated users
// Get simple departments list for student entry (non-admin)
router.get('/departments/simple', authenticate, hierarchyController.getSimpleDepartments.bind(hierarchyController));

// Get departments by faculty or all departments
router.get('/departments', authenticate, hierarchyController.getDepartments.bind(hierarchyController));

// Get department by ID with programs
router.get('/departments/:id', authenticate, hierarchyController.getDepartmentById.bind(hierarchyController));

// Create new department
router.post('/departments', authenticate, hierarchyController.createDepartment.bind(hierarchyController));

// Update department
router.put('/departments/:id', authenticate, hierarchyController.updateDepartment.bind(hierarchyController));

// Delete department
router.delete('/departments/:id', authenticate, hierarchyController.deleteDepartment.bind(hierarchyController));

/**
 * PROGRAM MANAGEMENT ENDPOINTS
 */

// Get programs by department or all programs
// Public endpoint to get programs for a department (for student entry) - make readable by all authenticated users
router.get('/programs', authenticate, hierarchyController.getPrograms.bind(hierarchyController));

// Get program by ID with sections
router.get('/programs/:id', authenticate, hierarchyController.getProgramById.bind(hierarchyController));

// Create new program
router.post('/programs', authenticate, hierarchyController.createProgram.bind(hierarchyController));

// Update program
router.put('/programs/:id', authenticate, hierarchyController.updateProgram.bind(hierarchyController));

// Delete program
router.delete('/programs/:id', authenticate, hierarchyController.deleteProgram.bind(hierarchyController));

/**
 * UTILITY ENDPOINTS
 */

// Get faculty types enum values
router.get('/faculty-types', authenticate, hierarchyController.getFacultyTypes.bind(hierarchyController));

// Get program types enum values
router.get('/program-types', authenticate, hierarchyController.getProgramTypes.bind(hierarchyController));

// Get all users who can be heads/coordinators
router.get('/potential-heads', authenticate, hierarchyController.getPotentialHeads.bind(hierarchyController));

// Get hierarchy statistics
router.get('/stats', authenticate, hierarchyController.getHierarchyStats.bind(hierarchyController));

// Get all sections with full details
router.get('/sections', authenticate, hierarchyController.getSections.bind(hierarchyController));

export default router;