import express from 'express';
import { authenticate } from '../middlewares/auth';
import { requirePermission } from '../middlewares/permissions';
import { AnalyticsController } from '../controllers/analyticsController';

const router = express.Router();
const analyticsController = new AnalyticsController();

// Global analytics (for users with view_analytics permission)
router.get('/global', 
  authenticate, 
  async (req, res, next) => {
    // Check if user has global analytics permission
    const user = (req as any).user;
    if (user?.role === 'superadmin') return next();
    
    // Check if user has analytics permission in any department
    const hasGlobalPermission = user?.departmentPermissions?.some((dept: any) => 
      dept.permissions?.view_analytics === true ||
      dept.permissions?.department_analytics === true ||
      dept.permissions?.Analytics === true
    );
    
    if (!hasGlobalPermission) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Analytics permission required.'
      });
    }
    next();
  },
  analyticsController.getGlobalAnalytics.bind(analyticsController)
);

// Department-specific analytics
router.get('/department/:dept', 
  authenticate,
  async (req, res, next) => {
    const { dept } = req.params;
    const user = (req as any).user;
    
    if (user?.role === 'superadmin') return next();
    
    // Check if user has analytics permission in ANY department
    // If they have analytics permission, they can view all departments
    const hasAnalyticsPermission = user?.departmentPermissions?.some((d: any) => 
      d.permissions?.department_analytics === true || 
      d.permissions?.view_analytics === true ||
      d.permissions?.Analytics === true
    );
    
    if (!hasAnalyticsPermission) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Analytics permission required.`
      });
    }
    next();
  },
  analyticsController.getDepartmentAnalytics.bind(analyticsController)
);

// Dashboard analytics endpoint (backward compatibility)
router.get('/dashboard', authenticate, analyticsController.getDashboardAnalytics.bind(analyticsController));

// Card analytics endpoint
router.get('/cards', authenticate, analyticsController.getCardAnalytics.bind(analyticsController));

// Leaderboard endpoints
router.get('/leaderboard/students',
  authenticate,
  async (req, res, next) => {
    const user = (req as any).user;
    if (user?.role === 'superadmin') return next();
    
    // Check if user has analytics permission
    const hasPermission = user?.departmentPermissions?.some((d: any) => 
      d.permissions?.Analytics === true ||
      d.permissions?.view_analytics === true ||
      d.permissions?.department_analytics === true
    );
    
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Analytics permission required.'
      });
    }
    next();
  },
  analyticsController.getStudentLeaderboard.bind(analyticsController)
);

router.get('/leaderboard/faculty',
  authenticate,
  async (req, res, next) => {
    const user = (req as any).user;
    if (user?.role === 'superadmin') return next();
    
    // Check if user has analytics permission
    const hasPermission = user?.departmentPermissions?.some((d: any) => 
      d.permissions?.Analytics === true ||
      d.permissions?.view_analytics === true ||
      d.permissions?.department_analytics === true
    );
    
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Analytics permission required.'
      });
    }
    next();
  },
  analyticsController.getFacultyLeaderboard.bind(analyticsController)
);

router.get('/leaderboard/staff',
  authenticate,
  async (req, res, next) => {
    const user = (req as any).user;
    if (user?.role === 'superadmin') return next();
    
    // Check if user has analytics permission
    const hasPermission = user?.departmentPermissions?.some((d: any) => 
      d.permissions?.Analytics === true ||
      d.permissions?.view_analytics === true ||
      d.permissions?.department_analytics === true
    );
    
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Analytics permission required.'
      });
    }
    next();
  },
  analyticsController.getStaffLeaderboard.bind(analyticsController)
);

// Root analytics endpoint (keeping for compatibility)
router.get('/', authenticate, analyticsController.getAnalyticsInfo.bind(analyticsController));

export default router;