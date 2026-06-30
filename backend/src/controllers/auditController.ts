import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Type for extended AuditLog (after migration)
// These fields will be available after running: npx prisma migrate dev && npx prisma generate
interface ExtendedAuditLog {
  id: string;
  actorId: string | null;
  action: string;
  targetTable: string | null;
  targetId: string | null;
  details: any;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
  // New fields from migration
  eventName?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  actorRole?: string | null;
  actorDepartment?: string | null;
  beforeState?: any;
  afterState?: any;
  requestId?: string | null;
  serviceName?: string | null;
  outcome?: string | null;
  errorMessage?: string | null;
  metadata?: any;
  actor?: {
    id: string;
    uid: string;
    email: string | null;
    role: string;
  } | null;
}

export class AuditController {
  /**
   * Get all audit logs with pagination and filtering (for users with audit_logs permission)
   */
  async getAuditLogs(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      // Check if user has permission to view all audit logs
      const hasPermission = this.checkPermission(user, 'audit_logs');
      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view audit logs'
        });
      }

      const {
        page = 1,
        limit = 50,
        entityType,
        action,
        actorId,
        actorRole,
        outcome,
        startDate,
        endDate,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      // Build where clause
      const whereClause: any = {};

      if (entityType) {
        whereClause.entityType = entityType as string;
      }

      if (action) {
        whereClause.action = { contains: action as string, mode: 'insensitive' };
      }

      if (actorId) {
        whereClause.actorId = actorId as string;
      }

      if (actorRole) {
        whereClause.actorRole = actorRole as string;
      }

      if (outcome) {
        whereClause.outcome = outcome as string;
      }

      if (startDate) {
        whereClause.createdAt = {
          ...whereClause.createdAt,
          gte: new Date(startDate as string)
        };
      }

      if (endDate) {
        whereClause.createdAt = {
          ...whereClause.createdAt,
          lte: new Date(endDate as string)
        };
      }

      if (search) {
        whereClause.OR = [
          { eventName: { contains: search as string, mode: 'insensitive' } },
          { action: { contains: search as string, mode: 'insensitive' } },
          { entityId: { contains: search as string, mode: 'insensitive' } },
          { actorRole: { contains: search as string, mode: 'insensitive' } },
          { actorDepartment: { contains: search as string, mode: 'insensitive' } },
          { errorMessage: { contains: search as string, mode: 'insensitive' } },
          { serviceName: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      // Get total count and logs
      const [totalCount, rawLogs] = await Promise.all([
        prisma.auditLog.count({ where: whereClause }),
        prisma.auditLog.findMany({
          where: whereClause,
          include: {
            actor: {
              select: {
                id: true,
                uid: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: { [sortBy as string]: sortOrder },
          skip,
          take: limitNum
        })
      ]);

      // Cast to extended type (after migration these fields will exist)
      const logs = rawLogs as unknown as ExtendedAuditLog[];

      // Format logs for frontend
      const formattedLogs = logs.map(log => ({
        id: log.id,
        eventName: log.eventName || null,
        action: log.action,
        entityType: log.entityType || log.targetTable || null,
        entityId: log.entityId || log.targetId || null,
        actorId: log.actorId,
        actorRole: log.actorRole || null,
        actorDepartment: log.actorDepartment || null,
        actor: log.actor ? {
          id: log.actor.id,
          uid: log.actor.uid,
          email: log.actor.email,
          role: log.actor.role
        } : null,
        outcome: log.outcome || 'success',
        errorMessage: log.errorMessage || null,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        requestId: log.requestId || null,
        serviceName: log.serviceName || null,
        beforeState: log.beforeState || null,
        afterState: log.afterState || null,
        metadata: log.metadata || null,
        details: log.details,
        createdAt: log.createdAt
      }));

      res.json({
        success: true,
        data: formattedLogs,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(totalCount / limitNum),
          totalItems: totalCount,
          itemsPerPage: limitNum
        }
      });
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch audit logs'
      });
    }
  }

  /**
   * Get audit logs for a specific department
   */
  async getDepartmentAuditLogs(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { departmentType } = req.params;
      
      // Check if user has permission for department audit logs
      const hasPermission = this.checkDepartmentPermission(user, departmentType, 'department_audit_logs');
      
      if (!hasPermission && user.role !== 'superadmin') {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view department audit logs'
        });
      }

      const {
        page = 1,
        limit = 50,
        entityType,
        action,
        outcome,
        startDate,
        endDate,
        search,
        sortBy = 'createdAt',
        sortOrder = 'desc'
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      // Build where clause with department filter
      const whereClause: any = {
        actorDepartment: departmentType.toUpperCase()
      };

      // Map department type to entity types
      const departmentEntityMapping: Record<string, string[]> = {
        'admission': ['student', 'card'],
        'registrar': ['student', 'card'],
        'hr-teaching': ['faculty', 'employee', 'card'],
        'hr-staff': ['staff', 'employee', 'card'],
        'HR_TEACHING': ['faculty', 'employee', 'card'],
        'HR_NON_TEACHING': ['staff', 'employee', 'card'],
        'ADMISSION': ['student', 'card'],
        'REGISTRAR': ['student', 'card']
      };

      // Also include logs that affect entities owned by this department
      const deptEntityTypes = departmentEntityMapping[departmentType] || departmentEntityMapping[departmentType.toUpperCase()];
      if (deptEntityTypes) {
        whereClause.OR = [
          { actorDepartment: departmentType.toUpperCase() },
          { entityType: { in: deptEntityTypes } }
        ];
        delete whereClause.actorDepartment;
      }

      if (entityType) {
        whereClause.entityType = entityType as string;
      }

      if (action) {
        whereClause.action = { contains: action as string, mode: 'insensitive' };
      }

      if (outcome) {
        whereClause.outcome = outcome as string;
      }

      if (startDate) {
        whereClause.createdAt = {
          ...whereClause.createdAt,
          gte: new Date(startDate as string)
        };
      }

      if (endDate) {
        whereClause.createdAt = {
          ...whereClause.createdAt,
          lte: new Date(endDate as string)
        };
      }

      if (search) {
        whereClause.AND = [
          ...(whereClause.AND || []),
          {
            OR: [
              { eventName: { contains: search as string, mode: 'insensitive' } },
              { action: { contains: search as string, mode: 'insensitive' } },
              { entityId: { contains: search as string, mode: 'insensitive' } }
            ]
          }
        ];
      }

      const [totalCount, rawLogs] = await Promise.all([
        prisma.auditLog.count({ where: whereClause }),
        prisma.auditLog.findMany({
          where: whereClause,
          include: {
            actor: {
              select: {
                id: true,
                uid: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: { [sortBy as string]: sortOrder },
          skip,
          take: limitNum
        })
      ]);

      // Cast to extended type
      const logs = rawLogs as unknown as ExtendedAuditLog[];

      const formattedLogs = logs.map(log => ({
        id: log.id,
        eventName: log.eventName || null,
        action: log.action,
        entityType: log.entityType || log.targetTable || null,
        entityId: log.entityId || log.targetId || null,
        actorId: log.actorId,
        actorRole: log.actorRole || null,
        actorDepartment: log.actorDepartment || null,
        actor: log.actor ? {
          id: log.actor.id,
          uid: log.actor.uid,
          email: log.actor.email,
          role: log.actor.role
        } : null,
        outcome: log.outcome || 'success',
        errorMessage: log.errorMessage || null,
        ipAddress: log.ipAddress,
        beforeState: log.beforeState || null,
        afterState: log.afterState || null,
        metadata: log.metadata || null,
        details: log.details,
        createdAt: log.createdAt
      }));

      res.json({
        success: true,
        data: formattedLogs,
        pagination: {
          currentPage: pageNum,
          totalPages: Math.ceil(totalCount / limitNum),
          totalItems: totalCount,
          itemsPerPage: limitNum
        }
      });
    } catch (error) {
      console.error('Error fetching department audit logs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch department audit logs'
      });
    }
  }

  /**
   * Get audit logs for a specific entity
   */
  async getEntityAuditLogs(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { entityType, entityId } = req.params;
      
      // Check permission to view audit logs
      const hasPermission = this.checkPermission(user, 'audit_logs');
      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view audit logs'
        });
      }

      // Use OR to support both old (targetTable/targetId) and new (entityType/entityId) fields
      const whereClause: any = {
        OR: [
          { entityType, entityId },
          { targetTable: entityType, targetId: entityId }
        ]
      };

      const rawLogs = await prisma.auditLog.findMany({
        where: whereClause,
        include: {
          actor: {
            select: {
              id: true,
              uid: true,
              email: true,
              role: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 100
      });

      // Cast to extended type
      const logs = rawLogs as unknown as ExtendedAuditLog[];

      const formattedLogs = logs.map(log => ({
        id: log.id,
        eventName: log.eventName || null,
        action: log.action,
        entityType: log.entityType || log.targetTable || null,
        entityId: log.entityId || log.targetId || null,
        actor: log.actor ? {
          id: log.actor.id,
          uid: log.actor.uid,
          email: log.actor.email,
          role: log.actor.role
        } : null,
        outcome: log.outcome || 'success',
        beforeState: log.beforeState || null,
        afterState: log.afterState || null,
        details: log.details,
        createdAt: log.createdAt
      }));

      res.json({
        success: true,
        data: formattedLogs
      });
    } catch (error) {
      console.error('Error fetching entity audit logs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch entity audit logs'
      });
    }
  }

  /**
   * Get audit log statistics
   */
  async getAuditStats(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      const hasPermission = this.checkPermission(user, 'audit_logs');
      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view audit statistics'
        });
      }

      const { startDate, endDate } = req.query;

      const whereClause: any = {};
      if (startDate) {
        whereClause.createdAt = { gte: new Date(startDate as string) };
      }
      if (endDate) {
        whereClause.createdAt = { 
          ...whereClause.createdAt, 
          lte: new Date(endDate as string) 
        };
      }

      const [
        totalLogs,
        successLogs,
        failureLogs,
        actionStats,
        recentActivityRaw
      ] = await Promise.all([
        prisma.auditLog.count({ where: whereClause }),
        prisma.auditLog.count({ 
          where: { ...whereClause, outcome: 'success' } 
        }).catch(() => 0), // Will fail before migration, return 0
        prisma.auditLog.count({ 
          where: { ...whereClause, outcome: 'failure' } 
        }).catch(() => 0), // Will fail before migration, return 0
        prisma.auditLog.groupBy({
          by: ['action'],
          where: whereClause,
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 10
        }),
        prisma.auditLog.findMany({
          where: whereClause,
          select: {
            id: true,
            action: true,
            createdAt: true
          },
          orderBy: { createdAt: 'desc' },
          take: 10
        })
      ]);

      // Cast recent activity to extended type
      const recentActivity = recentActivityRaw as unknown as ExtendedAuditLog[];

      res.json({
        success: true,
        data: {
          totalLogs,
          successLogs,
          failureLogs,
          successRate: totalLogs > 0 ? ((successLogs / totalLogs) * 100).toFixed(2) : 0,
          actionBreakdown: actionStats.map(s => ({
            action: s.action,
            count: s._count?.id || 0
          })),
          entityBreakdown: [], // Populate after migration
          recentActivity: recentActivity.map(log => ({
            id: log.id,
            eventName: log.eventName || null,
            action: log.action,
            entityType: log.entityType || null,
            actorRole: log.actorRole || null,
            outcome: log.outcome || 'success',
            createdAt: log.createdAt
          }))
        }
      });
    } catch (error) {
      console.error('Error fetching audit statistics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch audit statistics'
      });
    }
  }

  /**
   * Export audit logs to CSV
   */
  async exportAuditLogs(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (user.role !== 'superadmin') {
        return res.status(403).json({
          success: false,
          error: 'Only superadmin can export audit logs'
        });
      }

      const { startDate, endDate, entityType, action } = req.query;

      const whereClause: any = {};
      if (startDate) {
        whereClause.createdAt = { gte: new Date(startDate as string) };
      }
      if (endDate) {
        whereClause.createdAt = { 
          ...whereClause.createdAt, 
          lte: new Date(endDate as string) 
        };
      }
      if (entityType) {
        whereClause.entityType = entityType as string;
      }
      if (action) {
        whereClause.action = action as string;
      }

      const rawLogs = await prisma.auditLog.findMany({
        where: whereClause,
        include: {
          actor: {
            select: {
              uid: true,
              email: true,
              role: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 10000 // Limit to 10k records for export
      });

      // Cast to extended type
      const logs = rawLogs as unknown as ExtendedAuditLog[];

      // Generate CSV
      const headers = [
        'ID',
        'Timestamp',
        'Event',
        'Action',
        'Entity Type',
        'Entity ID',
        'Actor Email',
        'Actor Role',
        'Outcome',
        'IP Address'
      ].join(',');

      const rows = logs.map(log => [
        log.id,
        log.createdAt.toISOString(),
        log.eventName || '',
        log.action,
        log.entityType || log.targetTable || '',
        log.entityId || log.targetId || '',
        log.actor?.email || '',
        log.actorRole || log.actor?.role || '',
        log.outcome || 'success',
        log.ipAddress || ''
      ].map(field => `"${String(field).replace(/"/g, '""')}"`).join(','));

      const csv = [headers, ...rows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=audit-logs-${new Date().toISOString().split('T')[0]}.csv`);
      res.send(csv);
    } catch (error) {
      console.error('Error exporting audit logs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to export audit logs'
      });
    }
  }

  private checkPermission(user: any, permission: string): boolean {
    if (user.role === 'superadmin') return true;
    if (!user.departmentPermissions || !Array.isArray(user.departmentPermissions)) return false;
    
    // Check if user has the permission in ANY of their departments
    return user.departmentPermissions.some((deptPerm: any) => {
      const perms = deptPerm.permissions;
      if (!perms) return false;
      if (Array.isArray(perms)) return perms.includes(permission);
      if (typeof perms === 'object') return !!perms[permission];
      return false;
    });
  }

  private checkDepartmentPermission(user: any, departmentType: string, permission: string): boolean {
    if (user.role === 'superadmin') return true;
    if (!user.departmentPermissions || !Array.isArray(user.departmentPermissions)) return false;
    
    const normalizedDeptType = departmentType.toUpperCase().replace(/-/g, '_');
    
    return user.departmentPermissions.some((deptPerm: any) => {
      const deptMatch = deptPerm.departmentType === normalizedDeptType || 
                        deptPerm.departmentType?.toUpperCase() === normalizedDeptType;
      if (!deptMatch) return false;
      
      const perms = deptPerm.permissions;
      if (!perms) return false;
      if (Array.isArray(perms)) return perms.includes(permission);
      if (typeof perms === 'object') return !!perms[permission];
      return false;
    });
  }
}

export const auditController = new AuditController();
