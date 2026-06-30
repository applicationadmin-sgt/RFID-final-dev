import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { UserRole } from '../types';
import { 
  auditCreate, 
  auditUpdate, 
  auditDelete,
  auditStatusChange
} from '../services/auditService';

const prisma = new PrismaClient();

export class HierarchyController {
  /**
   * Helper function to check admin role
   */
  private requireAdminRole(user: any): boolean {
    return user?.role === UserRole.SUPER_ADMIN || user?.role === UserRole.ADMIN;
  }

  /**
   * Helper function to check if user has student data entry permission
   */
  private hasStudentDataEntryPermission(user: any): boolean {
    if (!user) return false;
    
    // Superadmin has all permissions
    if (user.role === 'superadmin') return true;
    
    // Check department permissions
    if (!user.departmentPermissions || !Array.isArray(user.departmentPermissions)) return false;
    
    // Check if any department permission includes student_data_entry_edit
    return user.departmentPermissions.some((deptPerm: any) => 
      deptPerm.permissions && deptPerm.permissions.includes('student_data_entry_edit')
    );
  }

  /**
   * FACULTY MANAGEMENT METHODS
   */

  /**
   * Get simple faculties list for student entry (non-admin)
   */
  async getSimpleFaculties(req: Request, res: Response) {
    try {
      const { limit = 100, isActive = true } = req.query;

      const faculties = await prisma.facultySchoolList.findMany({
        where: {
          isActive: isActive === 'true',
        },
        select: {
          id: true,
          facultyName: true,
          facultyCode: true,
        },
        orderBy: {
          facultyName: 'asc',
        },
        take: Number(limit),
      });

      res.json({
        success: true,
        data: {
          faculties,
          total: faculties.length,
        },
      });
    } catch (error) {
      console.error('Error fetching faculties for student entry:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculties',
      });
    }
  }

  /**
   * Get all faculties with departments and programs count (admin only)
   */
  async getFaculties(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { page = 1, limit = 10, search, facultyType, isActive } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const where: any = {};
      
      if (search) {
        where.OR = [
          { facultyName: { contains: search as string, mode: 'insensitive' } },
          { facultyCode: { contains: search as string, mode: 'insensitive' } },
          { shortName: { contains: search as string, mode: 'insensitive' } },
        ];
      }
      
      if (facultyType) {
        where.facultyType = facultyType;
      }
      
      if (isActive !== undefined) {
        where.isActive = isActive === 'true';
      }

      const [faculties, total] = await Promise.all([
        prisma.facultySchoolList.findMany({
          where,
          skip,
          take: Number(limit),
          include: {
            headOfFaculty: {
              select: {
                id: true,
                uid: true,
                email: true,
                employeeDetails: {
                  select: {
                    firstName: true,
                    lastName: true,
                    displayName: true,
                  },
                },
              },
            },
            departments: {
              select: {
                id: true,
                departmentName: true,
                isActive: true,
                _count: {
                  select: {
                    programs: true,
                  },
                },
              },
            },
            _count: {
              select: {
                departments: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        }),
        prisma.facultySchoolList.count({ where }),
      ]);

      res.json({
        success: true,
        data: {
          faculties,
          pagination: {
            current: Number(page),
            total: Math.ceil(total / Number(limit)),
            count: total,
          },
        },
      });
    } catch (error) {
      console.error('Error fetching faculties:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculties',
      });
    }
  }

  /**
   * Get faculty by ID with full details
   */
  async getFacultyById(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;

      const faculty = await prisma.facultySchoolList.findUnique({
        where: { id },
        include: {
          headOfFaculty: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                  designation: true,
                  empId: true,
                },
              },
            },
          },
          departments: {
            include: {
              headOfDepartment: {
                select: {
                  id: true,
                  uid: true,
                  email: true,
                  employeeDetails: {
                    select: {
                      firstName: true,
                      lastName: true,
                      displayName: true,
                    },
                  },
                },
              },
              _count: {
                select: {
                  programs: true,
                  employees: true,
                },
              },
            },
            orderBy: {
              departmentName: 'asc',
            },
          },
        },
      });

      if (!faculty) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found',
        });
      }

      res.json({
        success: true,
        data: faculty,
      });
    } catch (error) {
      console.error('Error fetching faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty',
      });
    }
  }

  /**
   * Create new faculty
   */
  async createFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const {
        facultyCode,
        facultyName,
        facultyType,
        shortName,
        description,
        establishedYear,
        headOfFacultyId,
        contactEmail,
        contactPhone,
        officeLocation,
        websiteUrl,
      } = req.body;

      // Validate required fields
      if (!facultyCode || !facultyName || !facultyType) {
        return res.status(400).json({
          success: false,
          error: 'Faculty code, name, and type are required',
        });
      }

      // Check if faculty code already exists
      const existingFaculty = await prisma.facultySchoolList.findUnique({
        where: { facultyCode },
      });

      if (existingFaculty) {
        return res.status(400).json({
          success: false,
          error: 'Faculty code already exists',
        });
      }

      // Validate head of faculty if provided
      if (headOfFacultyId) {
        const headUser = await prisma.userLogin.findUnique({
          where: { id: headOfFacultyId },
          select: { id: true, role: true },
        });

        if (!headUser) {
          return res.status(400).json({
            success: false,
            error: 'Head of faculty user not found',
          });
        }
      }

      const faculty = await prisma.facultySchoolList.create({
        data: {
          facultyCode,
          facultyName,
          facultyType,
          shortName,
          description,
          establishedYear: establishedYear ? Number(establishedYear) : null,
          headOfFacultyId,
          contactEmail,
          contactPhone,
          officeLocation,
          websiteUrl,
        },
        include: {
          headOfFaculty: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      // Audit log: Faculty created
      await auditCreate(req, 'faculty_school', faculty.id, {
        facultyCode: faculty.facultyCode,
        facultyName: faculty.facultyName,
        facultyType: faculty.facultyType,
      });

      res.status(201).json({
        success: true,
        data: faculty,
        message: 'Faculty created successfully',
      });
    } catch (error) {
      console.error('Error creating faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create faculty',
      });
    }
  }

  /**
   * Update faculty
   */
  async updateFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;
      const {
        facultyCode,
        facultyName,
        facultyType,
        shortName,
        description,
        establishedYear,
        headOfFacultyId,
        contactEmail,
        contactPhone,
        officeLocation,
        websiteUrl,
        isActive,
      } = req.body;

      // Check if faculty exists
      const existingFaculty = await prisma.facultySchoolList.findUnique({
        where: { id },
      });

      if (!existingFaculty) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found',
        });
      }

      // Check if faculty code is unique (if changed)
      if (facultyCode && facultyCode !== existingFaculty.facultyCode) {
        const codeExists = await prisma.facultySchoolList.findUnique({
          where: { facultyCode },
        });

        if (codeExists) {
          return res.status(400).json({
            success: false,
            error: 'Faculty code already exists',
          });
        }
      }

      // Validate head of faculty if provided
      if (headOfFacultyId) {
        const headUser = await prisma.userLogin.findUnique({
          where: { id: headOfFacultyId },
          select: { id: true, role: true },
        });

        if (!headUser) {
          return res.status(400).json({
            success: false,
            error: 'Head of faculty user not found',
          });
        }
      }

      const updatedFaculty = await prisma.facultySchoolList.update({
        where: { id },
        data: {
          facultyCode,
          facultyName,
          facultyType,
          shortName,
          description,
          establishedYear: establishedYear ? Number(establishedYear) : null,
          headOfFacultyId,
          contactEmail,
          contactPhone,
          officeLocation,
          websiteUrl,
          isActive,
        },
        include: {
          headOfFaculty: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                },
              },
            },
          },
          _count: {
            select: {
              departments: true,
            },
          },
        },
      });

      // Audit log: Faculty updated
      await auditUpdate(
        req,
        'faculty_school',
        id,
        {
          facultyCode: existingFaculty.facultyCode,
          facultyName: existingFaculty.facultyName,
          facultyType: existingFaculty.facultyType,
          isActive: existingFaculty.isActive,
        },
        {
          facultyCode: updatedFaculty.facultyCode,
          facultyName: updatedFaculty.facultyName,
          facultyType: updatedFaculty.facultyType,
          isActive: updatedFaculty.isActive,
        }
      );

      res.json({
        success: true,
        data: updatedFaculty,
        message: 'Faculty updated successfully',
      });
    } catch (error) {
      console.error('Error updating faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update faculty',
      });
    }
  }

  /**
   * Delete faculty
   */
  async deleteFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;

      // Check if faculty exists
      const faculty = await prisma.facultySchoolList.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              departments: true,
            },
          },
        },
      });

      if (!faculty) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found',
        });
      }

      // Check if faculty has departments
      if (faculty._count.departments > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete faculty with existing departments. Please delete all departments first.',
        });
      }

      await prisma.facultySchoolList.delete({
        where: { id },
      });

      // Audit log: Faculty deleted
      await auditDelete(req, 'faculty_school', id, {
        facultyCode: faculty.facultyCode,
        facultyName: faculty.facultyName,
        facultyType: faculty.facultyType,
      });

      res.json({
        success: true,
        message: 'Faculty deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete faculty',
      });
    }
  }

  /**
   * DEPARTMENT MANAGEMENT METHODS
   */

  /**
   * Get simple departments list for student entry (non-admin)
   */
  async getSimpleDepartments(req: Request, res: Response) {
    try {
      const { facultyId, limit = 100, isActive = true } = req.query;

      // Build where clause - facultyId is now optional
      const where: any = {
        isActive: isActive === 'true',
      };

      // Add facultyId filter only if provided (for student entries)
      if (facultyId) {
        where.facultyId = facultyId as string;
      }

      const departments = await prisma.department.findMany({
        where,
        select: {
          id: true,
          departmentName: true,
          departmentCode: true,
          facultyId: true,
        },
        orderBy: {
          departmentName: 'asc',
        },
        take: Number(limit),
      });

      res.json({
        success: true,
        data: {
          departments,
          total: departments.length,
        },
      });
    } catch (error) {
      console.error('Error fetching departments for student entry:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch departments',
      });
    }
  }

  /**
   * Get departments by faculty or all departments
   */
  async getDepartments(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { page = 1, limit = 10, search, facultyId, isActive } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const where: any = {};
      
      if (search) {
        where.OR = [
          { departmentName: { contains: search as string, mode: 'insensitive' } },
          { departmentCode: { contains: search as string, mode: 'insensitive' } },
          { shortName: { contains: search as string, mode: 'insensitive' } },
        ];
      }
      
      if (facultyId) {
        where.facultyId = facultyId;
      }
      
      if (isActive !== undefined) {
        where.isActive = isActive === 'true';
      }

      const [departments, total] = await Promise.all([
        prisma.department.findMany({
          where,
          skip,
          take: Number(limit),
          include: {
            faculty: {
              select: {
                id: true,
                facultyName: true,
                facultyCode: true,
                shortName: true,
              },
            },
            headOfDepartment: {
              select: {
                id: true,
                uid: true,
                email: true,
                employeeDetails: {
                  select: {
                    firstName: true,
                    lastName: true,
                    displayName: true,
                  },
                },
              },
            },
            _count: {
              select: {
                programs: true,
                employees: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        }),
        prisma.department.count({ where }),
      ]);

      res.json({
        success: true,
        data: {
          departments,
          pagination: {
            current: Number(page),
            total: Math.ceil(total / Number(limit)),
            count: total,
          },
        },
      });
    } catch (error) {
      console.error('Error fetching departments:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch departments',
      });
    }
  }

  /**
   * Get department by ID with programs
   */
  async getDepartmentById(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;

      const department = await prisma.department.findUnique({
        where: { id },
        include: {
          faculty: {
            select: {
              id: true,
              facultyName: true,
              facultyCode: true,
              shortName: true,
            },
          },
          headOfDepartment: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                  designation: true,
                  empId: true,
                },
              },
            },
          },
          programs: {
            include: {
              programCoordinator: {
                select: {
                  id: true,
                  uid: true,
                  email: true,
                  employeeDetails: {
                    select: {
                      firstName: true,
                      lastName: true,
                      displayName: true,
                    },
                  },
                },
              },
              _count: {
                select: {
                  sections: true,
                },
              },
            },
            orderBy: {
              programName: 'asc',
            },
          },
          _count: {
            select: {
              employees: true,
            },
          },
        },
      });

      if (!department) {
        return res.status(404).json({
          success: false,
          error: 'Department not found',
        });
      }

      res.json({
        success: true,
        data: department,
      });
    } catch (error) {
      console.error('Error fetching department:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch department',
      });
    }
  }

  /**
   * Create new department
   */
  async createDepartment(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const {
        facultyId,
        departmentCode,
        departmentName,
        shortName,
        description,
        establishedYear,
        headOfDepartmentId,
        contactEmail,
        contactPhone,
        officeLocation,
        budgetAllocation,
      } = req.body;

      // Validate required fields
      if (!facultyId || !departmentCode || !departmentName) {
        return res.status(400).json({
          success: false,
          error: 'Faculty ID, department code, and name are required',
        });
      }

      // Check if faculty exists
      const faculty = await prisma.facultySchoolList.findUnique({
        where: { id: facultyId },
      });

      if (!faculty) {
        return res.status(400).json({
          success: false,
          error: 'Faculty not found',
        });
      }

      // Check if department code already exists
      const existingDepartment = await prisma.department.findUnique({
        where: { departmentCode },
      });

      if (existingDepartment) {
        return res.status(400).json({
          success: false,
          error: 'Department code already exists',
        });
      }

      // Validate head of department if provided
      if (headOfDepartmentId) {
        const headUser = await prisma.userLogin.findUnique({
          where: { id: headOfDepartmentId },
          select: { id: true, role: true },
        });

        if (!headUser) {
          return res.status(400).json({
            success: false,
            error: 'Head of department user not found',
          });
        }
      }

      const department = await prisma.department.create({
        data: {
          facultyId,
          departmentCode,
          departmentName,
          shortName,
          description,
          establishedYear: establishedYear ? Number(establishedYear) : null,
          headOfDepartmentId,
          contactEmail,
          contactPhone,
          officeLocation,
          budgetAllocation: budgetAllocation ? Number(budgetAllocation) : null,
        },
        include: {
          faculty: {
            select: {
              id: true,
              facultyName: true,
              facultyCode: true,
              shortName: true,
            },
          },
          headOfDepartment: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      // Audit log: Department created
      await auditCreate(req, 'department', department.id, {
        departmentCode: department.departmentCode,
        departmentName: department.departmentName,
        facultyId: department.facultyId,
        facultyName: department.faculty.facultyName
      });

      res.status(201).json({
        success: true,
        data: department,
        message: 'Department created successfully',
      });
    } catch (error) {
      console.error('Error creating department:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create department',
      });
    }
  }

  /**
   * Update department
   */
  async updateDepartment(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;
      const {
        facultyId,
        departmentCode,
        departmentName,
        shortName,
        description,
        establishedYear,
        headOfDepartmentId,
        contactEmail,
        contactPhone,
        officeLocation,
        budgetAllocation,
        isActive,
      } = req.body;

      // Check if department exists
      const existingDepartment = await prisma.department.findUnique({
        where: { id },
      });

      if (!existingDepartment) {
        return res.status(404).json({
          success: false,
          error: 'Department not found',
        });
      }

      // Check if faculty exists (if changed)
      if (facultyId && facultyId !== existingDepartment.facultyId) {
        const faculty = await prisma.facultySchoolList.findUnique({
          where: { id: facultyId },
        });

        if (!faculty) {
          return res.status(400).json({
            success: false,
            error: 'Faculty not found',
          });
        }
      }

      // Check if department code is unique (if changed)
      if (departmentCode && departmentCode !== existingDepartment.departmentCode) {
        const codeExists = await prisma.department.findUnique({
          where: { departmentCode },
        });

        if (codeExists) {
          return res.status(400).json({
            success: false,
            error: 'Department code already exists',
          });
        }
      }

      // Validate head of department if provided
      if (headOfDepartmentId) {
        const headUser = await prisma.userLogin.findUnique({
          where: { id: headOfDepartmentId },
          select: { id: true, role: true },
        });

        if (!headUser) {
          return res.status(400).json({
            success: false,
            error: 'Head of department user not found',
          });
        }
      }

      const updatedDepartment = await prisma.department.update({
        where: { id },
        data: {
          facultyId,
          departmentCode,
          departmentName,
          shortName,
          description,
          establishedYear: establishedYear ? Number(establishedYear) : null,
          headOfDepartmentId,
          contactEmail,
          contactPhone,
          officeLocation,
          budgetAllocation: budgetAllocation ? Number(budgetAllocation) : null,
          isActive,
        },
        include: {
          faculty: {
            select: {
              id: true,
              facultyName: true,
              facultyCode: true,
              shortName: true,
            },
          },
          headOfDepartment: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                },
              },
            },
          },
          _count: {
            select: {
              programs: true,
              employees: true,
            },
          },
        },
      });

      res.json({
        success: true,
        data: updatedDepartment,
        message: 'Department updated successfully',
      });
    } catch (error) {
      console.error('Error updating department:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update department',
      });
    }
  }

  /**
   * Delete department
   */
  async deleteDepartment(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;

      // Check if department exists
      const department = await prisma.department.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              programs: true,
              employees: true,
            },
          },
        },
      });

      if (!department) {
        return res.status(404).json({
          success: false,
          error: 'Department not found',
        });
      }

      // Check if department has programs or employees
      if (department._count.programs > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete department with existing programs. Please delete all programs first.',
        });
      }

      if (department._count.employees > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete department with assigned employees. Please reassign employees first.',
        });
      }

      await prisma.department.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Department deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting department:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete department',
      });
    }
  }

  /**
   * PROGRAM MANAGEMENT METHODS
   */

  /**
   * Get programs by department or all programs
   */
  async getPrograms(req: Request, res: Response) {
    try {
      const { page = 1, limit = 10, search, departmentId, programType, isActive } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const where: any = {};
      
      if (search) {
        where.OR = [
          { programName: { contains: search as string, mode: 'insensitive' } },
          { programCode: { contains: search as string, mode: 'insensitive' } },
          { shortName: { contains: search as string, mode: 'insensitive' } },
        ];
      }
      
      if (departmentId) {
        where.departmentId = departmentId;
      }
      
      if (programType) {
        where.programType = programType;
      }
      
      if (isActive !== undefined) {
        where.isActive = isActive === 'true';
      }

      const [programs, total] = await Promise.all([
        prisma.program.findMany({
          where,
          skip,
          take: Number(limit),
          include: {
            department: {
              select: {
                id: true,
                departmentName: true,
                departmentCode: true,
                shortName: true,
                faculty: {
                  select: {
                    id: true,
                    facultyName: true,
                    facultyCode: true,
                    shortName: true,
                  },
                },
              },
            },
            programCoordinator: {
              select: {
                id: true,
                uid: true,
                email: true,
                employeeDetails: {
                  select: {
                    firstName: true,
                    lastName: true,
                    displayName: true,
                  },
                },
              },
            },
            _count: {
              select: {
                sections: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        }),
        prisma.program.count({ where }),
      ]);

      res.json({
        success: true,
        data: {
          programs,
          pagination: {
            current: Number(page),
            total: Math.ceil(total / Number(limit)),
            count: total,
          },
        },
      });
    } catch (error) {
      console.error('Error fetching programs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch programs',
      });
    }
  }

  /**
   * Get program by ID with sections
   */
  async getProgramById(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;

      const program = await prisma.program.findUnique({
        where: { id },
        include: {
          department: {
            select: {
              id: true,
              departmentName: true,
              departmentCode: true,
              shortName: true,
              faculty: {
                select: {
                  id: true,
                  facultyName: true,
                  facultyCode: true,
                  shortName: true,
                },
              },
            },
          },
          programCoordinator: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                  designation: true,
                  empId: true,
                },
              },
            },
          },
          sections: {
            select: {
              id: true,
              sectionName: true,
              sectionCode: true,
              academicYear: true,
              semester: true,
              status: true,
              classTeacher: {
                select: {
                  id: true,
                  uid: true,
                  email: true,
                  employeeDetails: {
                    select: {
                      firstName: true,
                      lastName: true,
                      displayName: true,
                    },
                  },
                },
              },
              _count: {
                select: {
                  students: true,
                },
              },
            },
            orderBy: {
              sectionName: 'asc',
            },
          },
        },
      });

      if (!program) {
        return res.status(404).json({
          success: false,
          error: 'Program not found',
        });
      }

      res.json({
        success: true,
        data: program,
      });
    } catch (error) {
      console.error('Error fetching program:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch program',
      });
    }
  }

  /**
   * Create new program
   */
  async createProgram(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const {
        departmentId,
        programCode,
        programName,
        programType,
        shortName,
        description,
        durationYears,
        durationSemesters,
        totalCredits,
        admissionCapacity,
        programCoordinatorId,
        accreditationBody,
        accreditationStatus,
      } = req.body;

      // Validate required fields
      if (!departmentId || !programCode || !programName || !programType) {
        return res.status(400).json({
          success: false,
          error: 'Department ID, program code, name, and type are required',
        });
      }

      // Check if department exists
      const department = await prisma.department.findUnique({
        where: { id: departmentId },
      });

      if (!department) {
        return res.status(400).json({
          success: false,
          error: 'Department not found',
        });
      }

      // Check if program code already exists
      const existingProgram = await prisma.program.findUnique({
        where: { programCode },
      });

      if (existingProgram) {
        return res.status(400).json({
          success: false,
          error: 'Program code already exists',
        });
      }

      // Validate program coordinator if provided
      if (programCoordinatorId) {
        const coordinatorUser = await prisma.userLogin.findUnique({
          where: { id: programCoordinatorId },
          select: { id: true, role: true },
        });

        if (!coordinatorUser) {
          return res.status(400).json({
            success: false,
            error: 'Program coordinator user not found',
          });
        }
      }

      const program = await prisma.program.create({
        data: {
          departmentId,
          programCode,
          programName,
          programType,
          shortName,
          description,
          durationYears: durationYears ? Number(durationYears) : 4,
          durationSemesters: durationSemesters ? Number(durationSemesters) : 8,
          totalCredits: totalCredits ? Number(totalCredits) : null,
          admissionCapacity: admissionCapacity ? Number(admissionCapacity) : 0,
          programCoordinatorId,
          accreditationBody,
          accreditationStatus,
        },
        include: {
          department: {
            select: {
              id: true,
              departmentName: true,
              departmentCode: true,
              shortName: true,
              faculty: {
                select: {
                  id: true,
                  facultyName: true,
                  facultyCode: true,
                  shortName: true,
                },
              },
            },
          },
          programCoordinator: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      // Audit log: Program created
      await auditCreate(req, 'program', program.id, {
        programCode: program.programCode,
        programName: program.programName,
        programType: program.programType,
        departmentId: program.departmentId,
        departmentName: program.department.departmentName
      });

      res.status(201).json({
        success: true,
        data: program,
        message: 'Program created successfully',
      });
    } catch (error) {
      console.error('Error creating program:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create program',
      });
    }
  }

  /**
   * Update program
   */
  async updateProgram(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;
      const {
        departmentId,
        programCode,
        programName,
        programType,
        shortName,
        description,
        durationYears,
        durationSemesters,
        totalCredits,
        admissionCapacity,
        currentEnrollment,
        programCoordinatorId,
        accreditationBody,
        accreditationStatus,
        isActive,
      } = req.body;

      // Check if program exists
      const existingProgram = await prisma.program.findUnique({
        where: { id },
      });

      if (!existingProgram) {
        return res.status(404).json({
          success: false,
          error: 'Program not found',
        });
      }

      // Check if department exists (if changed)
      if (departmentId && departmentId !== existingProgram.departmentId) {
        const department = await prisma.department.findUnique({
          where: { id: departmentId },
        });

        if (!department) {
          return res.status(400).json({
            success: false,
            error: 'Department not found',
          });
        }
      }

      // Check if program code is unique (if changed)
      if (programCode && programCode !== existingProgram.programCode) {
        const codeExists = await prisma.program.findUnique({
          where: { programCode },
        });

        if (codeExists) {
          return res.status(400).json({
            success: false,
            error: 'Program code already exists',
          });
        }
      }

      // Validate program coordinator if provided
      if (programCoordinatorId) {
        const coordinatorUser = await prisma.userLogin.findUnique({
          where: { id: programCoordinatorId },
          select: { id: true, role: true },
        });

        if (!coordinatorUser) {
          return res.status(400).json({
            success: false,
            error: 'Program coordinator user not found',
          });
        }
      }

      const updatedProgram = await prisma.program.update({
        where: { id },
        data: {
          departmentId,
          programCode,
          programName,
          programType,
          shortName,
          description,
          durationYears: durationYears ? Number(durationYears) : undefined,
          durationSemesters: durationSemesters ? Number(durationSemesters) : undefined,
          totalCredits: totalCredits ? Number(totalCredits) : undefined,
          admissionCapacity: admissionCapacity ? Number(admissionCapacity) : undefined,
          currentEnrollment: currentEnrollment ? Number(currentEnrollment) : undefined,
          programCoordinatorId,
          accreditationBody,
          accreditationStatus,
          isActive,
        },
        include: {
          department: {
            select: {
              id: true,
              departmentName: true,
              departmentCode: true,
              shortName: true,
              faculty: {
                select: {
                  id: true,
                  facultyName: true,
                  facultyCode: true,
                  shortName: true,
                },
              },
            },
          },
          programCoordinator: {
            select: {
              id: true,
              uid: true,
              email: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true,
                },
              },
            },
          },
          _count: {
            select: {
              sections: true,
            },
          },
        },
      });

      res.json({
        success: true,
        data: updatedProgram,
        message: 'Program updated successfully',
      });
    } catch (error) {
      console.error('Error updating program:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update program',
      });
    }
  }

  /**
   * Delete program
   */
  async deleteProgram(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const { id } = req.params;

      // Check if program exists
      const program = await prisma.program.findUnique({
        where: { id },
        include: {
          _count: {
            select: {
              sections: true,
            },
          },
        },
      });

      if (!program) {
        return res.status(404).json({
          success: false,
          error: 'Program not found',
        });
      }

      // Check if program has sections
      if (program._count.sections > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete program with existing sections. Please delete all sections first.',
        });
      }

      await prisma.program.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Program deleted successfully',
      });
    } catch (error) {
      console.error('Error deleting program:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete program',
      });
    }
  }

  /**
   * UTILITY METHODS
   */

  /**
   * Get faculty types enum values
   */
  async getFacultyTypes(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const facultyTypes = [
        { value: 'engineering', label: 'Engineering' },
        { value: 'management', label: 'Management' },
        { value: 'arts', label: 'Arts' },
        { value: 'science', label: 'Science' },
        { value: 'medical', label: 'Medical' },
        { value: 'law', label: 'Law' },
        { value: 'other', label: 'Other' },
      ];

      res.json({
        success: true,
        data: facultyTypes,
      });
    } catch (error) {
      console.error('Error fetching faculty types:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty types',
      });
    }
  }

  /**
   * Get program types enum values
   */
  async getProgramTypes(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const programTypes = [
        { value: 'undergraduate', label: 'Undergraduate' },
        { value: 'postgraduate', label: 'Postgraduate' },
        { value: 'doctoral', label: 'Doctoral' },
        { value: 'diploma', label: 'Diploma' },
        { value: 'certificate', label: 'Certificate' },
      ];

      res.json({
        success: true,
        data: programTypes,
      });
    } catch (error) {
      console.error('Error fetching program types:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch program types',
      });
    }
  }

  /**
   * Get all users who can be heads/coordinators
   */
  async getPotentialHeads(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const users = await prisma.userLogin.findMany({
        where: {
          role: {
            in: ['admin', 'faculty', 'staff'],
          },
          status: 'active',
          employeeDetails: {
            isActive: true,
          },
        },
        select: {
          id: true,
          uid: true,
          email: true,
          role: true,
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              displayName: true,
              designation: true,
              empId: true,
            },
          },
        },
        orderBy: {
          employeeDetails: {
            firstName: 'asc',
          },
        },
      });

      res.json({
        success: true,
        data: users,
      });
    } catch (error) {
      console.error('Error fetching potential heads:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch potential heads',
      });
    }
  }

  /**
   * Get hierarchy statistics
   */
  async getHierarchyStats(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.requireAdminRole(user)) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. Admin role required.',
        });
      }

      const [
        totalFaculties,
        activeFaculties,
        totalDepartments,
        activeDepartments,
        totalPrograms,
        activePrograms,
        totalSections,
        totalStudents,
      ] = await Promise.all([
        prisma.facultySchoolList.count(),
        prisma.facultySchoolList.count({ where: { isActive: true } }),
        prisma.department.count(),
        prisma.department.count({ where: { isActive: true } }),
        prisma.program.count(),
        prisma.program.count({ where: { isActive: true } }),
        prisma.section.count(),
        prisma.studentDetails.count(),
      ]);

      const stats = {
        faculties: {
          total: totalFaculties,
          active: activeFaculties,
          inactive: totalFaculties - activeFaculties,
        },
        departments: {
          total: totalDepartments,
          active: activeDepartments,
          inactive: totalDepartments - activeDepartments,
        },
        programs: {
          total: totalPrograms,
          active: activePrograms,
          inactive: totalPrograms - activePrograms,
        },
        sections: {
          total: totalSections,
        },
        students: {
          total: totalStudents,
        },
      };

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      console.error('Error fetching hierarchy stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch hierarchy statistics',
      });
    }
  }

  /**
   * Get all sections with program, department, and faculty details
   */
  async getSections(req: Request, res: Response) {
    try {
      const { programId, isActive = 'true' } = req.query;

      const where: any = {};
      
      if (programId) {
        where.programId = programId as string;
      }
      
      if (isActive !== undefined) {
        where.isActive = isActive === 'true';
      }

      const sections = await prisma.section.findMany({
        where,
        include: {
          program: {
            include: {
              department: {
                include: {
                  faculty: true
                }
              }
            }
          }
        },
        orderBy: [
          { academicYear: 'desc' },
          { semester: 'asc' },
          { sectionName: 'asc' }
        ]
      });

      res.json({
        success: true,
        data: sections.map(section => ({
          id: section.id,
          name: section.sectionName,
          academicYear: section.academicYear,
          semester: section.semester,
          program: {
            id: section.program.id,
            name: section.program.programName,
            programType: section.program.programType,
            department: {
              id: section.program.department.id,
              name: section.program.department.departmentName,
              faculty: {
                id: section.program.department.faculty.id,
                name: section.program.department.faculty.facultyName,
                facultyType: section.program.department.faculty.facultyType
              }
            }
          }
        }))
      });
    } catch (error) {
      console.error('Error fetching sections:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch sections',
      });
    }
  }
}