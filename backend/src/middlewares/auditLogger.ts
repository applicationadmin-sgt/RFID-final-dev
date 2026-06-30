/**
 * Enhanced Audit Logger Middleware
 * 
 * This middleware provides request-level audit logging as a fallback mechanism.
 * For detailed, operation-specific audit logging, use the auditService directly
 * in controllers.
 * 
 * This middleware:
 * - Assigns a unique request ID to each request for correlation
 * - Logs state-changing operations (POST, PUT, DELETE, PATCH)
 * - Integrates with the centralized audit service
 * - Never blocks or fails the primary request
 */

import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from './auth';
import { 
  generateRequestId, 
  extractClientIp, 
  maskSensitiveData,
  AuditAction,
  EntityType 
} from '../services/auditService';

const prisma = new PrismaClient();

// Extend Express Request to include requestId
declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

/**
 * Routes that should be skipped from audit logging
 */
const SKIP_ROUTES = [
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/health',
  '/health',
  '/favicon.ico',
];

/**
 * Map URL path segments to entity types
 */
const ENTITY_TYPE_MAP: Record<string, EntityType> = {
  'users': 'user',
  'user-management': 'user',
  'students': 'student',
  'student-approvals': 'student',
  'faculty': 'faculty',
  'faculty-approvals': 'faculty',
  'staff': 'staff',
  'staff-approvals': 'staff',
  'parents': 'parent',
  'cards': 'card',
  'card-management': 'card',
  'departments': 'department',
  'department-management': 'department',
  'hierarchy': 'faculty_school',
  'programs': 'program',
  'sections': 'section',
  'reissue': 'reissue_request',
  'user-permissions': 'user_permission',
};

/**
 * Map HTTP methods and URL patterns to actions
 */
function determineAction(method: string, url: string): AuditAction {
  const lowerUrl = url.toLowerCase();
  
  // Check for specific action patterns in URL
  if (lowerUrl.includes('/approve')) return 'approve';
  if (lowerUrl.includes('/reject')) return 'reject';
  if (lowerUrl.includes('/enable') || lowerUrl.includes('/activate')) return 'enable';
  if (lowerUrl.includes('/disable') || lowerUrl.includes('/deactivate')) return 'disable';
  if (lowerUrl.includes('/issue')) return 'issue';
  if (lowerUrl.includes('/reissue')) return 'reissue';
  if (lowerUrl.includes('/print')) return 'print';
  if (lowerUrl.includes('/upload') || lowerUrl.includes('/photo')) return 'upload';
  if (lowerUrl.includes('/password') || lowerUrl.includes('/reset')) return 'password_reset';
  if (lowerUrl.includes('/permission')) {
    return method === 'DELETE' ? 'permission_revoke' : 'permission_grant';
  }
  
  // Default based on HTTP method
  switch (method) {
    case 'POST': return 'create';
    case 'PUT':
    case 'PATCH': return 'update';
    case 'DELETE': return 'delete';
    default: return 'update';
  }
}

/**
 * Extract entity type from URL
 */
function extractEntityType(url: string): EntityType {
  const urlParts = url.split('/').filter(Boolean);
  // URL format: /api/{entity-type}/...
  const entitySegment = urlParts[1] || '';
  return ENTITY_TYPE_MAP[entitySegment] || 'user';
}

/**
 * Extract entity ID from URL
 */
function extractEntityId(url: string): string | null {
  const urlParts = url.split('/').filter(Boolean);
  // URL format: /api/{entity-type}/{id}/...
  const potentialId = urlParts[2];
  
  if (!potentialId) return null;
  
  // Check if it's a valid UUID
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(potentialId)) {
    return potentialId;
  }
  
  // Check if it's a numeric ID
  if (/^\d+$/.test(potentialId)) {
    return potentialId;
  }
  
  return null;
}

/**
 * Request ID middleware - assigns unique ID to each request
 */
export const requestIdMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  req.requestId = req.headers['x-request-id'] as string || generateRequestId();
  res.setHeader('X-Request-ID', req.requestId);
  next();
};

/**
 * Main audit logger middleware
 * 
 * NOTE: This middleware is currently DISABLED to prevent duplicate audit logs.
 * All audit logging is handled explicitly in controllers using auditService.
 * This middleware only assigns request IDs for correlation.
 */
export const auditLogger = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  // Ensure request has an ID
  if (!req.requestId) {
    req.requestId = generateRequestId();
  }

  // AUDIT LOGGING DISABLED - Controllers handle it explicitly
  // This prevents duplicate logs and allows for more accurate action naming
  
  // Skip the automatic audit logging logic
  if (true) {
    next();
    return;
  }

  // Store original res.json to intercept response
  const originalJson = res.json.bind(res);
  let responseData: any;
  let responseStatus: number;

  res.json = function (body: any) {
    responseData = body;
    responseStatus = res.statusCode;
    return originalJson(body);
  };

  // Store request body for audit (will be masked)
  const requestBody = { ...req.body };

  res.on('finish', async () => {
    // Only log state-changing operations
    if (!['POST', 'PUT', 'DELETE', 'PATCH'].includes(req.method)) {
      return;
    }

    // Only log if user is authenticated
    if (!req.user) {
      return;
    }

    // Skip certain routes
    if (SKIP_ROUTES.some(route => req.originalUrl.includes(route))) {
      return;
    }

    try {
      const action = determineAction(req.method, req.originalUrl);
      const entityType = extractEntityType(req.originalUrl);
      const entityId = extractEntityId(req.originalUrl);
      
      // Determine outcome based on response status
      const outcome = responseStatus < 400 ? 'success' : 'failure';
      const errorMessage = outcome === 'failure' && responseData?.error 
        ? String(responseData.error) 
        : null;

      // Mask sensitive data
      const maskedRequestBody = maskSensitiveData(requestBody);

      // Build event name
      const eventName = `${entityType}.${action}`;
      const legacyAction = `${action.toUpperCase()}_${entityType.toUpperCase().replace(/_/g, '')}`;

      await prisma.auditLog.create({
        data: {
          // Actor information
          actorId: req.user.id,
          actorRole: req.user.role,
          actorDepartment: req.user.employeeDetails?.department || null,

          // Event information
          eventName,
          action: legacyAction,
          entityType,
          entityId: entityId || undefined,

          // Legacy fields
          targetTable: entityType,
          targetId: entityId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(entityId) 
            ? entityId 
            : null,

          // State tracking (middleware only captures request body)
          afterState: maskedRequestBody,
          details: {
            method: req.method,
            url: req.originalUrl,
            requestBody: maskedRequestBody,
            responseStatus,
          },

          // Request context
          ipAddress: extractClientIp(req),
          userAgent: req.get('User-Agent') || null,
          requestId: req.requestId,
          serviceName: 'card-management-api',

          // Outcome
          outcome,
          errorMessage,

          metadata: {
            source: 'middleware',
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch (error) {
      // Log to console but never throw - audit logging should not break business logic
      console.error('[AuditMiddleware] Failed to write audit log:', error);
    }
  });

  next();
};