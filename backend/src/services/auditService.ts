/**
 * Centralized Audit Service
 * 
 * This service provides a consistent, tamper-resistant audit logging mechanism
 * for all state-changing operations in the RFID Card Management application.
 * 
 * Features:
 * - Automatic capture of actor, action, entity, and context
 * - Before/after state tracking for updates
 * - Sensitive field masking
 * - Failure-resilient (never breaks primary business logic)
 * - Extensible for new modules
 */

import { PrismaClient } from '@prisma/client';
import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

// ============================================================================
// Types and Interfaces
// ============================================================================

export type AuditOutcome = 'success' | 'failure';

export type AuditAction = 
  | 'create' 
  | 'update' 
  | 'delete' 
  | 'approve' 
  | 'reject'
  | 'enable'
  | 'disable'
  | 'issue'
  | 'reissue'
  | 'print'
  | 'login'
  | 'logout'
  | 'password_change'
  | 'password_reset'
  | 'otp_sent'
  | 'otp_verified'
  | 'permission_grant'
  | 'permission_revoke'
  | 'upload'
  | 'capture';

export type EntityType =
  | 'user'
  | 'student'
  | 'faculty'
  | 'staff'
  | 'parent'
  | 'card'
  | 'department'
  | 'faculty_school'
  | 'program'
  | 'section'
  | 'reissue_request'
  | 'detail_update_request'
  | 'user_permission'
  | 'department_permission';

export interface AuditActor {
  id: string;
  role: string;
  department?: string;
  email?: string;
}

export interface AuditContext {
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  serviceName?: string;
}

export interface AuditEventOptions {
  // Who performed the action
  actor: AuditActor;
  
  // What action was performed (domain-agnostic verb)
  action: AuditAction;
  
  // What entity type was affected
  entityType: EntityType;
  
  // Unique identifier of the affected entity
  entityId: string;
  
  // State before the operation (for updates)
  beforeState?: Record<string, any>;
  
  // State after the operation
  afterState?: Record<string, any>;
  
  // Additional context
  context?: AuditContext;
  
  // Outcome of the operation
  outcome?: AuditOutcome;
  
  // Error message if outcome is failure
  errorMessage?: string;
  
  // Additional metadata
  metadata?: Record<string, any>;
}

// ============================================================================
// Sensitive Fields Configuration
// ============================================================================

/**
 * Fields that should be masked in audit logs
 * These fields will be replaced with [REDACTED] or removed entirely
 */
const SENSITIVE_FIELDS = new Set([
  'password',
  'passwordHash',
  'password_hash',
  'oldPassword',
  'newPassword',
  'confirmPassword',
  'otp',
  'pin',
  'secret',
  'token',
  'accessToken',
  'refreshToken',
  'rfidUid',
  'rfid_uid',
  'apiKey',
  'api_key',
  'privateKey',
  'private_key',
  'creditCard',
  'credit_card',
  'ssn',
  'socialSecurityNumber',
]);

/**
 * Fields that should be partially masked (show only last 4 characters)
 */
const PARTIAL_MASK_FIELDS = new Set([
  'phone',
  'email',
]);

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Generate a unique request ID for correlation
 */
export function generateRequestId(): string {
  return uuidv4();
}

/**
 * Mask sensitive fields in an object
 */
export function maskSensitiveData(data: Record<string, any> | null | undefined): Record<string, any> {
  if (!data || typeof data !== 'object') {
    return {};
  }

  const masked: Record<string, any> = {};

  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    
    // Check if this is a sensitive field that should be completely redacted
    if (SENSITIVE_FIELDS.has(key) || SENSITIVE_FIELDS.has(lowerKey)) {
      masked[key] = '[REDACTED]';
      continue;
    }

    // Check if this is a field that should be partially masked
    if (PARTIAL_MASK_FIELDS.has(key) || PARTIAL_MASK_FIELDS.has(lowerKey)) {
      if (typeof value === 'string' && value.length > 4) {
        masked[key] = '***' + value.slice(-4);
      } else {
        masked[key] = '[REDACTED]';
      }
      continue;
    }

    // Recursively mask nested objects
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      masked[key] = maskSensitiveData(value);
      continue;
    }

    // Recursively mask arrays of objects
    if (Array.isArray(value)) {
      masked[key] = value.map(item => 
        typeof item === 'object' ? maskSensitiveData(item) : item
      );
      continue;
    }

    // Keep non-sensitive values as-is
    masked[key] = value;
  }

  return masked;
}

/**
 * Extract client IP address from request
 */
export function extractClientIp(req: Request): string {
  // Try multiple headers that might contain the real client IP
  const xForwardedFor = req.headers['x-forwarded-for'];
  const xRealIp = req.headers['x-real-ip'];
  const cfConnectingIp = req.headers['cf-connecting-ip']; // Cloudflare
  const xClientIp = req.headers['x-client-ip'];
  
  // Check x-forwarded-for (most common)
  if (typeof xForwardedFor === 'string') {
    const ips = xForwardedFor.split(',').map(ip => ip.trim());
    // Return the first non-private IP
    for (const ip of ips) {
      if (!ip.startsWith('10.') && !ip.startsWith('192.168.') && !ip.startsWith('172.')) {
        return ip;
      }
    }
    return ips[0]; // Return first IP if all are private
  }
  if (Array.isArray(xForwardedFor)) {
    return xForwardedFor[0];
  }
  
  // Check other headers
  if (typeof xRealIp === 'string') return xRealIp;
  if (typeof cfConnectingIp === 'string') return cfConnectingIp;
  if (typeof xClientIp === 'string') return xClientIp;
  
  // Fallback to Express IP or socket address
  return req.ip || req.socket.remoteAddress || 'unknown';
}

/**
 * Extract audit context from Express request
 */
export function extractAuditContext(req: Request): AuditContext {
  return {
    ipAddress: extractClientIp(req),
    userAgent: req.get('User-Agent') || undefined,
    requestId: (req as any).requestId || generateRequestId(),
    serviceName: 'card-management-api',
  };
}

/**
 * Extract actor information from authenticated request
 */
export function extractActor(req: Request): AuditActor | null {
  const user = (req as any).user;
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    role: user.role,
    department: user.employeeDetails?.department || undefined,
    email: user.email || undefined,
  };
}

/**
 * Build the event name from action and entity type
 * Format: entity.action (e.g., user.create, card.issue)
 */
function buildEventName(entityType: EntityType, action: AuditAction): string {
  return `${entityType}.${action}`;
}

/**
 * Build legacy action string for backward compatibility
 */
function buildLegacyAction(entityType: EntityType, action: AuditAction): string {
  return `${action.toUpperCase()}_${entityType.toUpperCase().replace(/_/g, '')}`;
}

// ============================================================================
// Main Audit Service Class
// ============================================================================

class AuditService {
  private static instance: AuditService;
  private enabled: boolean = true;

  private constructor() {
    // Check if audit logging is enabled via environment
    this.enabled = process.env.DISABLE_AUDIT_LOGGING !== 'true';
  }

  public static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  /**
   * Log an audit event
   * 
   * This method is fire-and-forget to ensure it never blocks business logic.
   * Errors are logged to console but never thrown.
   */
  async log(options: AuditEventOptions): Promise<void> {
    if (!this.enabled) {
      return;
    }

    try {
      const eventName = buildEventName(options.entityType, options.action);
      const legacyAction = buildLegacyAction(options.entityType, options.action);

      // Mask sensitive data in before/after states
      const maskedBeforeState = maskSensitiveData(options.beforeState);
      const maskedAfterState = maskSensitiveData(options.afterState);

      // Validate entity ID format for UUID fields
      let targetId: string | null = null;
      if (options.entityId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(options.entityId)) {
        targetId = options.entityId;
      }

      await prisma.auditLog.create({
        data: {
          // Actor information
          actorId: options.actor.id,
          actorRole: options.actor.role,
          actorDepartment: options.actor.department || null,

          // Event information
          eventName,
          action: legacyAction,
          entityType: options.entityType,
          entityId: options.entityId,

          // Legacy fields for backward compatibility
          targetTable: options.entityType,
          targetId,

          // State tracking
          beforeState: maskedBeforeState,
          afterState: maskedAfterState,
          details: {
            beforeState: maskedBeforeState,
            afterState: maskedAfterState,
          },

          // Request context
          ipAddress: options.context?.ipAddress || null,
          userAgent: options.context?.userAgent || null,
          requestId: options.context?.requestId || null,
          serviceName: options.context?.serviceName || 'card-management-api',

          // Outcome
          outcome: options.outcome || 'success',
          errorMessage: options.errorMessage || null,

          // Additional metadata
          metadata: options.metadata || {},
        },
      });
    } catch (error) {
      // Log to console but never throw - audit logging should not break business logic
      console.error('[AuditService] Failed to write audit log:', error);
      console.error('[AuditService] Event details:', {
        action: options.action,
        entityType: options.entityType,
        entityId: options.entityId,
        actorId: options.actor.id,
      });
    }
  }

  /**
   * Convenience method for logging from an Express request
   */
  async logFromRequest(
    req: Request,
    action: AuditAction,
    entityType: EntityType,
    entityId: string,
    options?: {
      beforeState?: Record<string, any>;
      afterState?: Record<string, any>;
      outcome?: AuditOutcome;
      errorMessage?: string;
      metadata?: Record<string, any>;
    }
  ): Promise<void> {
    const actor = extractActor(req);
    if (!actor) {
      console.warn('[AuditService] Cannot log audit event: no authenticated user');
      console.warn('[AuditService] Request URL:', req.originalUrl);
      console.warn('[AuditService] Request user:', (req as any).user);
      return;
    }

    const context = extractAuditContext(req);

    try {
      await this.log({
        actor,
        action,
        entityType,
        entityId,
        context,
        ...options,
      });
    } catch (error) {
      console.error('[AuditService] Failed to create audit log:', error);
      console.error('[AuditService] Action:', action, 'Entity:', entityType, 'ID:', entityId);
      // Don't throw - audit logging should never break business logic
    }
  }

  /**
   * Log a successful operation
   */
  async logSuccess(
    req: Request,
    action: AuditAction,
    entityType: EntityType,
    entityId: string,
    options?: {
      beforeState?: Record<string, any>;
      afterState?: Record<string, any>;
      metadata?: Record<string, any>;
    }
  ): Promise<void> {
    await this.logFromRequest(req, action, entityType, entityId, {
      ...options,
      outcome: 'success',
    });
  }

  /**
   * Log a failed operation
   */
  async logFailure(
    req: Request,
    action: AuditAction,
    entityType: EntityType,
    entityId: string,
    errorMessage: string,
    options?: {
      beforeState?: Record<string, any>;
      metadata?: Record<string, any>;
    }
  ): Promise<void> {
    await this.logFromRequest(req, action, entityType, entityId, {
      ...options,
      outcome: 'failure',
      errorMessage,
    });
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const auditService = AuditService.getInstance();

// ============================================================================
// Helper Functions for Common Operations
// ============================================================================

/**
 * Create an audit log for entity creation
 */
export async function auditCreate(
  req: Request,
  entityType: EntityType,
  entityId: string,
  createdData: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, 'create', entityType, entityId, {
    afterState: createdData,
    metadata,
  });
}

/**
 * Create an audit log for entity update
 */
export async function auditUpdate(
  req: Request,
  entityType: EntityType,
  entityId: string,
  beforeState: Record<string, any>,
  afterState: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, 'update', entityType, entityId, {
    beforeState,
    afterState,
    metadata,
  });
}

/**
 * Create an audit log for entity deletion
 */
export async function auditDelete(
  req: Request,
  entityType: EntityType,
  entityId: string,
  deletedData: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, 'delete', entityType, entityId, {
    beforeState: deletedData,
    metadata,
  });
}

/**
 * Create an audit log for approval operations
 */
export async function auditApprove(
  req: Request,
  entityType: EntityType,
  entityId: string,
  beforeState: Record<string, any>,
  afterState: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, 'approve', entityType, entityId, {
    beforeState,
    afterState,
    metadata,
  });
}

/**
 * Create an audit log for rejection operations
 */
export async function auditReject(
  req: Request,
  entityType: EntityType,
  entityId: string,
  beforeState: Record<string, any>,
  afterState: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, 'reject', entityType, entityId, {
    beforeState,
    afterState,
    metadata,
  });
}

/**
 * Create an audit log for status change (enable/disable)
 */
export async function auditStatusChange(
  req: Request,
  entityType: EntityType,
  entityId: string,
  beforeState: Record<string, any>,
  afterState: Record<string, any>,
  action: 'enable' | 'disable',
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, action, entityType, entityId, {
    beforeState,
    afterState,
    metadata,
  });
}

/**
 * Create an audit log for permission changes
 */
export async function auditPermissionChange(
  req: Request,
  entityType: EntityType,
  entityId: string,
  beforeState: Record<string, any>,
  afterState: Record<string, any>,
  action: 'permission_grant' | 'permission_revoke',
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, action, entityType, entityId, {
    beforeState,
    afterState,
    metadata,
  });
}

/**
 * Create an audit log for card operations
 */
export async function auditCardOperation(
  req: Request,
  action: 'issue' | 'reissue' | 'print',
  cardId: string,
  beforeState: Record<string, any>,
  afterState: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, action, 'card', cardId, {
    beforeState,
    afterState,
    metadata,
  });
}

/**
 * Create an audit log for authentication events
 */
export async function auditAuth(
  req: Request,
  action: 'login' | 'logout' | 'password_change' | 'password_reset' | 'otp_sent' | 'otp_verified',
  userId: string,
  outcome: AuditOutcome,
  errorMessage?: string,
  metadata?: Record<string, any>
): Promise<void> {
  const actor = extractActor(req) || {
    id: userId,
    role: 'unknown',
  };
  const context = extractAuditContext(req);

  await auditService.log({
    actor,
    action,
    entityType: 'user',
    entityId: userId,
    context,
    outcome,
    errorMessage,
    metadata,
  });
}

/**
 * Create an audit log for file/photo upload
 */
export async function auditUpload(
  req: Request,
  entityType: EntityType,
  entityId: string,
  uploadDetails: Record<string, any>,
  metadata?: Record<string, any>
): Promise<void> {
  await auditService.logSuccess(req, 'upload', entityType, entityId, {
    afterState: uploadDetails,
    metadata,
  });
}

export default auditService;
