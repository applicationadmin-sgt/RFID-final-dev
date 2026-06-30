import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { UserRole, DepartmentType } from '../types';

const prisma = new PrismaClient();

export class DepartmentController {
  async getDepartments(req: Request, res: Response) {
    try {
      console.log('Fetching all departments with permissions structure');
      
      // Define the 4 main departments with their available permissions
      const departments = [
        {
          id: 'ADMISSION',
          name: 'Admission Department',
          departmentType: 'ADMISSION',
          isActive: true,
          availablePermissions: [
            {
              key: 'student_data_entry_edit',
              name: 'Student Data Entry & Edit',
              description: 'Create and edit student information'
            },
            {
              key: 'approve_student_data',
              name: 'Approve Student Data',
              description: 'Approve student registrations and data changes'
            },
            {
              key: 'image_capture',
              name: 'Image Capture',
              description: 'Capture and manage student photos'
            },
            {
              key: 'card_printing',
              name: 'Card Print',
              description: 'Print RFID cards for students'
            },
            {
              key: 'reissue_management',
              name: 'Reissue Management',
              description: 'Handle card reissue requests'
            },
            {
              key: 'department_analytics',
              name: 'Department Analytics',
              description: 'View analytics for admission department only'
            },
            {
              key: 'view_analytics',
              name: 'Analytics',
              description: 'View all departments analytics'
            }
          ]
        },
        {
          id: 'REGISTRAR',
          name: 'Registrar Department',
          departmentType: 'REGISTRAR',
          isActive: true,
          availablePermissions: [
            {
              key: 'student_data_entry_edit',
              name: 'Student Data Entry & Edit',
              description: 'Create and edit student information post-admission'
            },
            {
              key: 'approve_student_data',
              name: 'Approve Student Data',
              description: 'Approve student data changes and updates'
            },
            {
              key: 'image_capture',
              name: 'Image Capture',
              description: 'Capture and manage student photos'
            },
            {
              key: 'card_printing',
              name: 'Card Print',
              description: 'Print RFID cards for students'
            },
            {
              key: 'reissue_management',
              name: 'Reissue Management',
              description: 'Handle card reissue requests'
            },
            {
              key: 'department_analytics',
              name: 'Department Analytics',
              description: 'View analytics for registrar department only'
            },
            {
              key: 'view_analytics',
              name: 'Analytics',
              description: 'View all departments analytics'
            }
          ]
        },
        {
          id: 'HR_TEACHING',
          name: 'HR Teaching Staff',
          departmentType: 'HR_TEACHING',
          isActive: true,
          availablePermissions: [
            {
              key: 'staff_data_entry_edit',
              name: 'Staff Data Entry & Edit',
              description: 'Create and edit teaching staff information'
            },
            {
              key: 'approve_staff_data',
              name: 'Approve Staff Data',
              description: 'Approve teaching staff registrations and data changes'
            },
            {
              key: 'image_capture',
              name: 'Image Capture',
              description: 'Capture and manage teaching staff photos'
            },
            {
              key: 'card_printing',
              name: 'Card Print',
              description: 'Print RFID cards for teaching staff'
            },
            {
              key: 'reissue_management',
              name: 'Reissue Management',
              description: 'Handle card reissue requests for teaching staff'
            },
            {
              key: 'department_analytics',
              name: 'Department Analytics',
              description: 'View analytics for HR teaching staff department only'
            },
            {
              key: 'view_analytics',
              name: 'Analytics',
              description: 'View all departments analytics'
            }
          ]
        },
        {
          id: 'HR_NON_TEACHING',
          name: 'HR Non-Teaching Staff',
          departmentType: 'HR_NON_TEACHING',
          isActive: true,
          availablePermissions: [
            {
              key: 'staff_data_entry_edit',
              name: 'Staff Data Entry & Edit',
              description: 'Create and edit non-teaching staff information'
            },
            {
              key: 'approve_staff_data',
              name: 'Approve Staff Data',
              description: 'Approve non-teaching staff registrations and data changes'
            },
            {
              key: 'image_capture',
              name: 'Image Capture',
              description: 'Capture and manage non-teaching staff photos'
            },
            {
              key: 'card_printing',
              name: 'Card Print',
              description: 'Print RFID cards for non-teaching staff'
            },
            {
              key: 'reissue_management',
              name: 'Reissue Management',
              description: 'Handle card reissue requests for non-teaching staff'
            },
            {
              key: 'department_analytics',
              name: 'Department Analytics',
              description: 'View analytics for HR non-teaching staff department only'
            },
            {
              key: 'view_analytics',
              name: 'Analytics',
              description: 'View all departments analytics'
            }
          ]
        }
      ];

      res.json({
        success: true,
        data: departments
      });
    } catch (error) {
      console.error('Error fetching departments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch departments'
      });
    }
  }

  async getUserDepartments(req: Request, res: Response) {
    try {
      // Get user ID from params (for admin viewing other users' departments)
      const { userId } = req.params;
      
      if (!userId) {
        return res.status(400).json({
          success: false,
          error: 'User ID is required'
        });
      }

      const userDepartments = await prisma.userDepartmentPermission.findMany({
        where: { 
          userId: userId,
          isActive: true 
        }
      });

      const departmentsWithPermissions = userDepartments.map((ud: any) => ({
        departmentType: ud.department,
        permissions: ud.permissions || {},
        assignedAt: ud.createdAt
      }));

      res.json({
        success: true,
        data: departmentsWithPermissions
      });
    } catch (error) {
      console.error('Error fetching user departments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user departments'
      });
    }
  }

  async assignUserDepartments(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { departments } = req.body;

      if (!Array.isArray(departments)) {
        return res.status(400).json({
          success: false,
          error: 'Departments must be an array'
        });
      }

      // Get user details for audit log
      const targetUser = await prisma.userLogin.findUnique({
        where: { id: userId },
        select: { uid: true, email: true, role: true }
      });

      // Capture before state
      const beforeState = await prisma.userDepartmentPermission.findMany({
        where: { userId: userId },
        select: { department: true, permissions: true }
      });

      // Use a transaction to ensure data consistency
      await prisma.$transaction(async (tx) => {
        // First, delete existing department permissions for this user
        await tx.userDepartmentPermission.deleteMany({
          where: { userId: userId }
        });

        const assignments = departments.map((dept: any) => ({
          userId: userId,
          department: dept.departmentType,
          permissions: dept.permissions || {},
          isActive: true
        }));

        // Insert new permissions if any
        if (assignments.length > 0) {
          await tx.userDepartmentPermission.createMany({
            data: assignments
          });
        }
      });

      // Audit log: Department access granted
      await prisma.auditLog.create({
        data: {
          actorId: (req as any).user.id,
          actorRole: (req as any).user.role,
          eventName: 'user.assign_departments',
          action: 'ASSIGN_DEPARTMENTS',
          entityType: 'user',
          entityId: userId,
          outcome: 'success',
          beforeState: { departments: beforeState },
          afterState: { departments: departments },
          metadata: {
            targetUser: {
              uid: targetUser?.uid,
              email: targetUser?.email,
              role: targetUser?.role
            },
            departmentCount: departments.length
          },
          ipAddress: (req as any).ip || req.socket.remoteAddress || 'unknown',
          userAgent: req.get('User-Agent') || null,
          requestId: (req as any).requestId,
          serviceName: 'card-management-api',
          details: {
            action: 'Assign Department Access',
            description: `Assigned ${departments.length} department(s) to user ${targetUser?.email}`
          }
        }
      }).catch(err => {
        console.error('Audit log failed (non-blocking):', err);
      });

      res.json({
        success: true,
        message: 'User departments assigned successfully'
      });
    } catch (error) {
      console.error('Error assigning user departments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to assign user departm'
      });
    }
  }

  async removeDepartmentAssignment(req: Request, res: Response) {
    try {
      const { userId, departmentType } = req.params;

      await prisma.userDepartmentPermission.updateMany({
        where: {
          userId: userId,
          department: departmentType as any
        },
        data: { isActive: false }
      });

      res.json({
        success: true,
        message: 'Department assignment removed successfully'
      });
    } catch (error) {
      console.error('Error removing department assignment:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to remove department assignment'
      });
    }
  }

  async getMyDepartments(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated'
        });
      }

      const userDepartments = await prisma.userDepartmentPermission.findMany({
        where: { 
          userId: userId,
          isActive: true 
        }
      });

      const departmentsWithPermissions = userDepartments.map((ud: any) => ({
        department: ud.department,
        permissions: ud.permissions || {},
        assignedAt: ud.createdAt
      }));

      res.json({
        success: true,
        data: departmentsWithPermissions
      });
    } catch (error) {
      console.error('Error fetching my departments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch my departments'
      });
    }
  }
}
