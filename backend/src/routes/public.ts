import express from 'express';
import { PublicController } from '../controllers/publicController';

const router = express.Router();

// Public routes - no authentication required
router.get('/student/:registrationNo', PublicController.getStudentProfile);
router.get('/employee/:empId', PublicController.getEmployeeProfile);
router.get('/profile/:uid', PublicController.getPublicProfile);

export default router;
