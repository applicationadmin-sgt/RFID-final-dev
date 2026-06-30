import { Router, Request, Response } from 'express';

const router = Router();

// DEPRECATED: This endpoint is deprecated. Please use /api/department-management endpoints instead.
router.get('/', (req: Request, res: Response) => {
  res.status(410).json({
    error: 'This endpoint is deprecated',
    message: 'Please use /api/department-management endpoints instead',
    newEndpoints: {
      getDepartments: 'GET /api/department-management/departments',
      assignDepartments: 'POST /api/department-management/user/:userId/departments', 
      getUserDepartments: 'GET /api/department-management/my-departments'
    }
  });
});

// Redirect all other department routes to the new system
router.all('*', (req: Request, res: Response) => {
  res.status(410).json({
    error: 'This endpoint is deprecated',
    message: 'Please use /api/department-management endpoints instead'
  });
});

export default router;