import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { 
  auditCreate, 
  auditUpdate, 
  auditDelete,
  auditPermissionChange 
} from '../services/auditService';

const prisma = new PrismaClient();

export class UserPermissionController {
  /**
   * Get user's departments and permissions
   */
  async getUserPermissions(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId } = req.params;

      const userPermissions = await prisma.userDepartmentPermission.findMany({
        where: { 
          userId: userId,
          isActive: true 
        },
        include: {
          user: {
            select: {
              id: true,
              uid: true,
              email: true
            }
          }
        }
      });

      res.json({
        success: true,
        data: userPermissions
      });
    } catch (error) {
      console.error('Error fetching user permissions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user permissions'
      });
    }
  }

  /**
   * Assign user to department
   */
  // Protect this route for superadmin only
  async assignUserToDepartment(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId } = req.params;
      const { departmentId } = req.body;

      // Validation
      if (!departmentId) {
        return res.status(400).json({
          success: false,
          error: 'Department ID is required'
        });
      }

      // Check if user exists
      const user = await prisma.userLogin.findUnique({
        where: { id: userId }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Check if department exists
      const department = await prisma.department.findUnique({
        where: { id: departmentId }
      });

      if (!department) {
        return res.status(404).json({
          success: false,
          error: 'Department not found'
        });
      }

      // Check if user is already assigned to this department
      const existingAssignment = await prisma.userDepartmentPermission.findFirst({
        where: {
          userId: userId,
          department: departmentId as any
        }
      });

      if (existingAssignment) {
        return res.status(400).json({
          success: false,
          error: 'User is already assigned to this department'
        });
      }

      // Create user department permission assignment
      const userDepartmentPermission = await prisma.userDepartmentPermission.create({
        data: {
          userId: userId,
          department: departmentId as any,
          permissions: {},
          isActive: true
        }
      });

      // Fetch the complete assignment
      const completeAssignment = await prisma.userDepartmentPermission.findUnique({
        where: { id: userDepartmentPermission.id },
        include: {
          user: {
            select: {
              id: true,
              uid: true,
              email: true
            }
          }
        }
      });

      // Audit log: Permission assignment
      await auditPermissionChange(
        req,
        'user_permission',
        userDepartmentPermission.id,
        {},
        { userId, department: departmentId, permissions: {} },
        'permission_grant',
        { targetUserId: userId, targetDepartment: departmentId }
      );

      res.status(201).json({
        success: true,
        data: completeAssignment,
        message: 'User assigned to department successfully'
      });
    } catch (error) {
      console.error('Error assigning user to department:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to assign user to department'
      });
    }
  }

  /**
   * Update user permissions for a department
   */
  async updateUserPermissions(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, departmentId } = req.params;
      const { permissions } = req.body;

      // Validation
      if (!permissions || typeof permissions !== 'object') {
        return res.status(400).json({
          success: false,
          error: 'Permissions object is required'
        });
      }

      // Check if user department assignment exists
      const userDepartmentPermission = await prisma.userDepartmentPermission.findFirst({
        where: {
          userId: userId,
          department: departmentId as any
        }
      });

      if (!userDepartmentPermission) {
        return res.status(404).json({
          success: false,
          error: 'User is not assigned to this department'
        });
      }

      // Update permissions
      const updatedPermission = await prisma.userDepartmentPermission.update({
        where: { id: userDepartmentPermission.id },
        data: {
          permissions: permissions
        },
        include: {
          user: {
            select: {
              id: true,
              uid: true,
              email: true
            }
          }
        }
      });

      // Audit log: Permission update
      await auditUpdate(
        req,
        'user_permission',
        userDepartmentPermission.id,
        { permissions: userDepartmentPermission.permissions },
        { permissions: permissions },
        { targetUserId: userId, targetDepartment: departmentId }
      );

      res.json({
        success: true,
        data: updatedPermission,
        message: 'User permissions updated successfully'
      });
    } catch (error) {
      console.error('Error updating user permissions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update user permissions'
      });
    }
  }

  /**
   * Remove user from department
   */
  async removeUserFromDepartment(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, departmentId } = req.params;

      // Check if user department assignment exists
      const userDepartmentPermission = await prisma.userDepartmentPermission.findFirst({
        where: {
          userId: userId,
          department: departmentId as any
        }
      });

      if (!userDepartmentPermission) {
        return res.status(404).json({
          success: false,
          error: 'User is not assigned to this department'
        });
      }

      // Delete user department assignment
      await prisma.userDepartmentPermission.delete({
        where: { id: userDepartmentPermission.id }
      });

      // Audit log: Permission revocation
      await auditPermissionChange(
        req,
        'user_permission',
        userDepartmentPermission.id,
        { 
          userId: userDepartmentPermission.userId, 
          department: userDepartmentPermission.department,
          permissions: userDepartmentPermission.permissions 
        },
        {},
        'permission_revoke',
        { targetUserId: userId, targetDepartment: departmentId }
      );

      res.json({
        success: true,
        message: 'User removed from department successfully'
      });
    } catch (error) {
      console.error('Error removing user from department:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to remove user from department'
      });
    }
  }

  /**
   * Check if user has specific permission
   */
  async checkUserPermission(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId } = req.params;
      const { permission, departmentId } = req.query;

      if (!permission) {
        return res.status(400).json({
          success: false,
          error: 'Permission parameter is required'
        });
      }

      let hasPermission = false;

      if (departmentId) {
        // Check permission for specific department
        const userDepartmentPermission = await prisma.userDepartmentPermission.findFirst({
          where: {
            userId: userId,
            department: departmentId as any,
            isActive: true
          }
        });

        if (userDepartmentPermission && userDepartmentPermission.permissions) {
          const permissions = userDepartmentPermission.permissions as any;
          hasPermission = permissions[permission as string] === true;
        }
      } else {
        // Check if user has permission in any department
        const userDepartmentPermissions = await prisma.userDepartmentPermission.findMany({
          where: {
            userId: userId,
            isActive: true
          }
        });

        for (const udp of userDepartmentPermissions) {
          if (udp.permissions) {
            const permissions = udp.permissions as any;
            if (permissions[permission as string] === true) {
              hasPermission = true;
              break;
            }
          }
        }
      }

      res.json({
        success: true,
        data: {
          hasPermission,
          permission,
          departmentId
        }
      });
    } catch (error) {
      console.error('Error checking user permission:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to check user permission'
      });
    }
  }

  /**
   * Update user departments and permissions
   */
  async updateUserDepartments(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, departmentId, permissions } = req.body;

      if (!userId || !departmentId) {
        return res.status(400).json({
          success: false,
          error: 'User ID and Department ID are required'
        });
      }

      // Start a transaction
      await prisma.$transaction(async (tx) => {
        // Find existing assignment
        const existing = await tx.userDepartmentPermission.findFirst({
          where: {
            userId: userId,
            department: departmentId as any
          }
        });

        if (existing) {
          // Update existing assignment
          await tx.userDepartmentPermission.update({
            where: { id: existing.id },
            data: {
              permissions: permissions || {},
              isActive: true
            }
          });
        } else {
          // Create new assignment
          await tx.userDepartmentPermission.create({
            data: {
              userId: userId,
              department: departmentId as any,
              permissions: permissions || {},
              isActive: true
            }
          });
        }
      });

      res.json({
        success: true,
        message: 'User departments and permissions updated successfully'
      });
    } catch (error) {
      console.error('Error updating user departments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update user departments'
      });
    }
  }

  /**
   * Get all users with their department assignments and permissions
   */
  async getAllUsersWithPermissions(req: AuthenticatedRequest, res: Response) {
    try {
      const users = await prisma.userLogin.findMany({
        include: {
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              displayName: true,
              empId: true,
              designation: true
            }
          },
          departmentPermissions: {
            where: { isActive: true }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      });

      res.json({
        success: true,
        data: users
      });
    } catch (error) {
      console.error('Error fetching users with permissions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users with permissions'
      });
    }
  }
}