import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { UserRole, UserRoleEnum } from '../types';

const prisma = new PrismaClient();

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    uid: string;
    email: string;
    role: UserRole;
    departmentPermissions?: any[];
    employeeDetails?: {
      department?: string;
      firstName?: string;
      lastName?: string;
      displayName?: string;
    };
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. No token provided.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    
    // Previously there was a hardcoded superadmin shortcut here for local testing.
    // We now require all authenticated users to exist in the database so
    // there is a single source of truth for user records and privileges.
    // If you need a superadmin account, run the provided seed script to create one.
    
    // Fetch user from database to ensure they still exist and are active
    const user = await prisma.userLogin.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        uid: true,
        email: true,
        role: true,
        status: true,
        departmentPermissions: {
          where: { isActive: true },
          select: {
            id: true,
            department: true,
            permissions: true,
            isActive: true,
            assignedAt: true,
          },
        },
        employeeDetails: {
          select: {
            firstName: true,
            lastName: true,
            displayName: true,
          },
        },
      },
    });

    if (!user || user.status !== 'active') {
      return res.status(401).json({
        success: false,
        error: 'Access denied. User not found or inactive.',
      });
    }

    req.user = {
      id: user.id,
      uid: user.uid,
      email: user.email || '',
      role: user.role as UserRole,
      departmentPermissions: user.departmentPermissions || [],
      employeeDetails: user.employeeDetails ? {
        department: undefined, // TODO: Fix department relation
        firstName: user.employeeDetails.firstName,
        lastName: user.employeeDetails.lastName || undefined,
        displayName: user.employeeDetails.displayName || undefined,
      } : undefined,
    };
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Invalid token.',
    });
  }
};

export const authorize = (...roles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. User not authenticated.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. Insufficient privileges.',
      });
    }

    next();
  };
};

export const checkPermission = (permission: string) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. User not authenticated.',
      });
    }

    // SuperAdmin has all permissions
    if (req.user.role === UserRole.SUPER_ADMIN) {
      return next();
    }

    // For now, check basic role-based permissions
    // TODO: Implement granular permissions from department role tables
    const hasPermission = checkRolePermission(req.user.role, permission);
    
    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: `Access denied. Missing permission: ${permission}`,
      });
    }

    next();
  };
};

// Helper function for role-based permissions
const checkRolePermission = (role: UserRole, permission: string): boolean => {
  const rolePermissions: Record<UserRole, string[]> = {
    [UserRole.SUPER_ADMIN]: ['*'], // All permissions
    [UserRole.ADMIN]: ['user.create', 'user.update', 'user.delete', 'card.issue', 'card.approve'],
    [UserRole.STUDENT]: ['card.view', 'card.request'],
    [UserRole.FACULTY]: ['card.view', 'card.request'],
    [UserRole.STAFF]: ['card.view', 'card.request', 'user.view'],
    [UserRole.PARENT]: ['card.view'],
  };

  const userPermissions = rolePermissions[role] || [];
  return userPermissions.includes('*') || userPermissions.includes(permission);
};

export const checkDepartmentAccess = () => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Access denied. User not authenticated.',
      });
    }

    // SuperAdmin and Admin have access to all departments
    if (req.user.role === UserRole.SUPER_ADMIN || req.user.role === UserRole.ADMIN) {
      return next();
    }

    // Extract department from request (could be in params, query, or body)
    const requestedDepartment = req.params.department || req.query.department || req.body.department;
    
    if (requestedDepartment && req.user.employeeDetails?.department !== requestedDepartment) {
      return res.status(403).json({
        success: false,
        error: 'Access denied. You can only access data from your own department.',
      });
    }

    next();
  };
};