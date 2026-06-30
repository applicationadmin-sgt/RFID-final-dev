import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from './auth';
import { UserRole } from '../types';

const prisma = new PrismaClient();

export interface PermissionCheckRequest extends AuthenticatedRequest {
  userPermissions?: {
    [department: string]: {
      [permission: string]: boolean;
    };
  };
  departmentPermissions?: any[];
}

/**
 * Middleware to check if user has specific department permission
 * @param department - Department enum (e.g., 'ADMISSION', 'REGISTRAR')
 * @param permission - Permission key (e.g., 'student_data_entry_edit', 'approve_student_data')
 */
export const requirePermission = (department: string, permission: string) => {
  return async (req: PermissionCheckRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      // Super admin has all permissions
      if (req.user.role === 'superadmin') {
        return next();
      }

      // Check if user has the specific department permission
      const userPermission = await prisma.userDepartmentPermission.findFirst({
        where: {
          userId: req.user.id,
          department: department as any,
          isActive: true
        }
      });

      if (!userPermission) {
        return res.status(403).json({
          success: false,
          error: `Access denied. You are not assigned to ${department} department.`
        });
      }

      // Check if user has the specific permission
      const permissions = userPermission.permissions as any;
      if (!permissions[permission]) {
        return res.status(403).json({
          success: false,
          error: `Access denied. You don't have permission for: ${permission}`
        });
      }

      // Attach user permissions to request for future use
      if (!req.userPermissions) {
        req.userPermissions = {};
      }
      if (!req.userPermissions[department]) {
        req.userPermissions[department] = {};
      }
      req.userPermissions[department] = permissions;

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error during permission check'
      });
    }
  };
};

/**
 * Middleware to check if user has permission in ANY of the specified departments
 * @param departments - Array of department enums (e.g., ['ADMISSION', 'REGISTRAR'])
 * @param permission - Permission key (e.g., 'student_data_entry_edit', 'approve_student_data')
 */
export const requireAnyDepartmentPermission = (departments: string[], permission: string) => {
  return async (req: PermissionCheckRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      // Super admin has all permissions
      if (req.user.role === 'superadmin') {
        return next();
      }

      // Check if user has the permission in any of the specified departments
      const userPermissions = await prisma.userDepartmentPermission.findMany({
        where: {
          userId: req.user.id,
          department: { in: departments as any[] },
          isActive: true
        }
      });

      if (!userPermissions.length) {
        return res.status(403).json({
          success: false,
          error: `Access denied. You are not assigned to any of these departments: ${departments.join(', ')}.`
        });
      }

      // Check if user has the specific permission in any department
      let hasPermission = false;
      let userDepartment = '';
      let validPermissions: any = {};

      for (const userPerm of userPermissions) {
        const permissions = userPerm.permissions as any;
        if (permissions[permission]) {
          hasPermission = true;
          userDepartment = userPerm.department;
          validPermissions = permissions;
          break;
        }
      }

      if (!hasPermission) {
        return res.status(403).json({
          success: false,
          error: `Access denied. You don't have permission for: ${permission} in any of your assigned departments.`
        });
      }

      // Attach user permissions to request for future use
      if (!req.userPermissions) {
        req.userPermissions = {};
      }
      if (!req.userPermissions[userDepartment]) {
        req.userPermissions[userDepartment] = {};
      }
      req.userPermissions[userDepartment] = validPermissions;

      next();
    } catch (error) {
      console.error('Multi-department permission check error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error during permission check'
      });
    }
  };
};

/**
 * Middleware to load all user permissions for a department
 * @param department - Department enum
 */
export const loadDepartmentPermissions = (department: string) => {
  return async (req: PermissionCheckRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      // Super admin has all permissions
      if (req.user.role === 'superadmin') {
        // Set all permissions to true for super admin
        req.userPermissions = {
          [department]: {
            student_data_entry_edit: true,
            approve_student_data: true,
            image_capture: true,
            card_printing: true,
            approve_reissue: true,
            view_logs_work: true,
            view_analytics: true
          }
        };
        return next();
      }

      // Load user's permissions for the department
      const userPermission = await prisma.userDepartmentPermission.findFirst({
        where: {
          userId: req.user.id,
          department: department as any,
          isActive: true
        }
      });

      if (!userPermission) {
        req.userPermissions = { [department]: {} };
      } else {
        req.userPermissions = {
          [department]: userPermission.permissions as any
        };
      }

      next();
    } catch (error) {
      console.error('Load permissions error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error during permission loading'
      });
    }
  };
};

/**
 * Helper function to check if student data is approved for photo capture and card printing
 * @param studentId - Student ID
 * @returns Object with approval status and capabilities
 */
export const checkStudentApprovalStatus = async (studentId: string) => {
  try {
    const student = await prisma.studentDetails.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        dataEntryStatus: true,
        dataApprovedBy: true,
        dataApprovedAt: true,
        photoCaptureAllowed: true,
        cardPrintAllowed: true
      }
    });

    if (!student) {
      return {
        exists: false,
        approved: false,
        canCapturePhoto: false,
        canPrintCard: false
      };
    }

    const isApproved = student.dataEntryStatus === 'approved';
    
    return {
      exists: true,
      approved: isApproved,
      canCapturePhoto: isApproved && student.photoCaptureAllowed,
      canPrintCard: isApproved && student.cardPrintAllowed,
      approvedBy: student.dataApprovedBy,
      approvedAt: student.dataApprovedAt
    };
  } catch (error) {
    console.error('Error checking student approval status:', error);
    return {
      exists: false,
      approved: false,
      canCapturePhoto: false,
      canPrintCard: false,
      error: 'Failed to check approval status'
    };
  }
};

/**
 * Middleware to check if student data is approved before allowing photo capture or card printing
 * @param operation - 'photo_capture' or 'card_printing'
 */
export const requireStudentApproval = (operation: 'photo_capture' | 'card_printing') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const studentId = req.params.studentId || req.body.studentId;
      
      if (!studentId) {
        return res.status(400).json({
          success: false,
          error: 'Student ID is required'
        });
      }

      const approvalStatus = await checkStudentApprovalStatus(studentId);
      
      if (!approvalStatus.exists) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      if (!approvalStatus.approved) {
        return res.status(403).json({
          success: false,
          error: 'Student data must be approved before this operation can be performed'
        });
      }

      if (operation === 'photo_capture' && !approvalStatus.canCapturePhoto) {
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed for this student'
        });
      }

      if (operation === 'card_printing' && !approvalStatus.canPrintCard) {
        return res.status(403).json({
          success: false,
          error: 'Card printing is not allowed for this student'
        });
      }

      next();
    } catch (error) {
      console.error('Student approval check error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error during approval check'
      });
    }
  };
};

/**
 * Helper function to check if faculty data is approved for photo capture and card printing
 * @param employeeId - Employee ID
 * @returns Object with approval status and capabilities
 */
export const checkFacultyApprovalStatus = async (employeeId: string) => {
  try {
    const employee = await prisma.hrTeachingStaffDetails.findFirst({
      where: { employeeId: employeeId }
    });

    if (!employee) {
      return {
        exists: false,
        approved: false,
        canCapturePhoto: false,
        canPrintCard: false
      };
    }

    const metadata = employee.metadata as any;
    const isApproved = metadata?.dataEntryStatus === 'approved';
    
    return {
      exists: true,
      approved: isApproved,
      canCapturePhoto: isApproved && metadata?.photoCaptureAllowed,
      canPrintCard: isApproved && metadata?.cardPrintAllowed,
      approvedBy: metadata?.dataApprovedById,
      approvedAt: metadata?.dataApprovedAt
    };
  } catch (error) {
    console.error('Error checking faculty approval status:', error);
    return {
      exists: false,
      approved: false,
      canCapturePhoto: false,
      canPrintCard: false,
      error: 'Failed to check approval status'
    };
  }
};

/**
 * Middleware to check if faculty data is approved before allowing photo capture or card printing
 * @param operation - 'photo_capture' or 'card_printing'
 */
export const requireFacultyApproval = (operation: 'photo_capture' | 'card_printing') => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const employeeId = req.params.employeeId || req.body.employeeId;
      
      if (!employeeId) {
        return res.status(400).json({
          success: false,
          error: 'Employee ID is required'
        });
      }

      const approvalStatus = await checkFacultyApprovalStatus(employeeId);
      
      if (!approvalStatus.exists) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      if (!approvalStatus.approved) {
        return res.status(403).json({
          success: false,
          error: 'Faculty data must be approved before this operation can be performed'
        });
      }

      if (operation === 'photo_capture' && !approvalStatus.canCapturePhoto) {
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed for this faculty'
        });
      }

      if (operation === 'card_printing' && !approvalStatus.canPrintCard) {
        return res.status(403).json({
          success: false,
          error: 'Card printing is not allowed for this faculty'
        });
      }

      next();
    } catch (error) {
      console.error('Faculty approval check error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error during approval check'
      });
    }
  };
};

/**
 * Middleware to require superadmin role
 */
export const requireSuperadmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      error: 'Access denied. User not authenticated.'
    });
  }

  if (req.user.role !== UserRole.SUPER_ADMIN) {
    return res.status(403).json({
      success: false,
      error: 'Access denied. Superadmin privileges required.'
    });
  }

  next();
};