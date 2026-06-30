import { Router } from 'express';
import { auditController } from '../controllers/auditController';
import { authenticate } from '../middlewares/auth';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Get all audit logs (superadmin/admin only)
router.get('/logs', (req, res) => auditController.getAuditLogs(req, res));

// Get audit statistics
router.get('/stats', (req, res) => auditController.getAuditStats(req, res));

// Export audit logs to CSV
router.get('/export', (req, res) => auditController.exportAuditLogs(req, res));

// Get department-specific audit logs
router.get('/department/:departmentType', (req, res) => 
  auditController.getDepartmentAuditLogs(req, res)
);

// Get audit logs for a specific entity
router.get('/entity/:entityType/:entityId', (req, res) => 
  auditController.getEntityAuditLogs(req, res)
);

export default router;
