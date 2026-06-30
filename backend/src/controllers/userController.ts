import { Request, Response } from 'express';
import * as bcrypt from 'bcryptjs';
import { PrismaClient, Prisma } from '@prisma/client';
import { AuthenticatedRequest } from '../middlewares/auth';
import { generateNextUID, generateRandomPassword, isValidEmail, isValidPhone } from '../utils/helpers';
import { UserRole, UserStatus, UserRoleEnum, CardStatusEnum } from '../types';
import { 
  auditCreate, 
  auditUpdate, 
  auditDelete, 
  auditStatusChange,
  auditAuth,
  auditService
} from '../services/auditService';

const prisma = new PrismaClient();

const deriveUniqueConstraintMessage = (error: unknown): string | null => {
  const rawMessage = error instanceof Error ? error.message : '';
  if (!rawMessage) return null;

  const match = rawMessage.match(/Unique constraint failed on the fields?:\s*\(([^)]+)\)/i);
  if (!match) return null;

  const fields = match[1]
    .split(',')
    .map((field) => field.replace(/["'`]/g, '').trim().toLowerCase());

  if (fields.some((field) => field.includes('uid'))) {
    return 'UID already exists';
  }
  if (fields.some((field) => field.includes('email'))) {
    return 'Email already exists';
  }
  if (fields.some((field) => field.includes('phone'))) {
    return 'Phone number already exists';
  }

  return 'Duplicate value detected for a unique field.';
};

export class UserController {
  /**
   * Create new user (superadmin only)
   */
  async createUser(req: Request, res: Response) {
    try {
      console.log('User creation request received');
      console.log('Request body:', req.body);
      
      const {
        uid,
        email,
        password,
        role,
        firstName,
        lastName,
        department,
        designation,
        empId,
        phone
      } = req.body;

      // Validation - different for superadmin
      if (role === 'superadmin') {
        // For superadmin, only email and phone are required
        // Phone will be used as the initial password
        if (!email || !phone || !role) {
          console.log('Validation failed - missing required fields for superadmin');
          return res.status(400).json({
            success: false,
            error: 'Email, phone, and role are required for superadmin'
          });
        }
      } else {
        // For other roles, require uid, password, role, and firstName
        if (!uid || !password || !role || !firstName) {
          console.log('Validation failed - missing required fields');
          return res.status(400).json({
            success: false,
            error: 'UID, password, role, and firstName are required'
          });
        }
      }

      console.log('Validation passed, checking for existing user...');

      // For superadmin, generate UID if not provided
      let finalUid = uid;
      if (role === 'superadmin' && !uid) {
        finalUid = await generateNextUID();
        console.log('Generated UID for superadmin:', finalUid);
      }

      // For superadmin, use phone as password if password not provided
      let finalPassword = password;
      if (role === 'superadmin' && !password && phone) {
        finalPassword = phone;
        console.log('Using phone as password for superadmin');
      }

      // Check if UID or email already exists
      let existingUser = null;
      try {
        existingUser = await prisma.userLogin.findFirst({
          where: {
            OR: [
              ...(finalUid ? [{ uid: finalUid }] : []),
              ...(email ? [{ email: email }] : [])
            ]
          }
        });
      } catch (dbError) {
        console.error('Database error during user lookup:', dbError);
        return res.status(500).json({
          success: false,
          error: 'Database connection error. Please check if PostgreSQL is running and accessible.'
        });
      }

      if (existingUser) {
        console.log('User already exists with UID or email');
        return res.status(400).json({
          success: false,
          error: 'User with this UID or email already exists'
        });
      }

      console.log('No existing user found, hashing password...');

      // Hash password
      const passwordHash = await bcrypt.hash(finalPassword, 12);
      console.log('Password hashed successfully');

      // Create user with employee details in a transaction
      console.log('Starting database transaction...');
      
      let result;
      try {
        result = await prisma.$transaction(async (tx: any) => {
          console.log('Creating user login record...');
          // Create user login
          const newUser = await tx.userLogin.create({
            data: {
              uid: finalUid,
              email: email || null,
              phone: phone || null,
              passwordHash,
              role: role as UserRoleEnum,
              status: 'active'
            }
          });

          console.log('User login created, creating employee details...');
          // Create employee details
          // For superadmin, use provided names or defaults
          const employeeDetails = await tx.employeeDetails.create({
            data: {
              userLoginId: newUser.id,
              firstName: firstName || (role === 'superadmin' ? 'Super' : 'User'),
              lastName: lastName || (role === 'superadmin' ? 'Admin' : null),
              displayName: firstName 
                ? `${firstName} ${lastName || ''}`.trim() 
                : (role === 'superadmin' ? 'Super Admin' : 'User'),
              designation: designation || null,
              empId: empId || null,
              isActive: true
            }
          });

          console.log('Employee details created successfully');
          return { user: newUser, employeeDetails };
        });
      } catch (transactionError: any) {
        console.error('Transaction error:', transactionError);
        
        // Check for Prisma unique constraint errors
        const prismaCode = (transactionError as any)?.code as string | undefined;
        const prismaMeta = (transactionError as any)?.meta as any;

        if (prismaCode === 'P2002' || transactionError instanceof Prisma.PrismaClientKnownRequestError) {
          const rawTarget = prismaMeta?.target;
          const targets: string[] = Array.isArray(rawTarget)
            ? rawTarget.filter((entry: unknown): entry is string => typeof entry === 'string')
            : typeof rawTarget === 'string'
              ? [rawTarget]
              : [];
          const normalizedTargets = targets.map(target => target.toLowerCase());

          const derived = deriveUniqueConstraintMessage(transactionError);

          let message = derived || 'Duplicate value detected for a unique field.';
          if (!derived && normalizedTargets.length) {
            if (normalizedTargets.some(field => field.includes('uid'))) {
              message = 'UID already exists';
            } else if (normalizedTargets.some(field => field.includes('email'))) {
              message = 'Email already exists';
            } else if (normalizedTargets.some(field => field.includes('phone'))) {
              message = 'Phone number already exists';
            }
          }

          return res.status(409).json({
            success: false,
            error: message,
            details: targets.length ? targets : undefined
          });
        }

        const derivedMessage = deriveUniqueConstraintMessage(transactionError);
        if (derivedMessage) {
          return res.status(409).json({
            success: false,
            error: derivedMessage
          });
        }

        return res.status(500).json({
          success: false,
          error: 'Failed to create user in database. Please check database connection.',
          details: process.env.NODE_ENV === 'development' ? transactionError.message : undefined
        });
      }

      console.log('User created successfully, preparing response...');

      // Return user data (without password hash)
      const responseData = {
        id: result.user.id,
        uid: result.user.uid,
        email: result.user.email,
        phone: result.user.phone,
        role: result.user.role,
        status: result.user.status,
        employeeDetails: {
          firstName: result.employeeDetails.firstName,
          lastName: result.employeeDetails.lastName,
          displayName: result.employeeDetails.displayName,
          designation: result.employeeDetails.designation,
          empId: result.employeeDetails.empId
        }
      };

      console.log('Sending success response');
      
      // Audit log: User creation
      await auditCreate(req, 'user', result.user.id, {
        uid: result.user.uid,
        email: result.user.email,
        role: result.user.role,
        status: result.user.status,
        employeeDetails: {
          firstName: result.employeeDetails.firstName,
          lastName: result.employeeDetails.lastName,
        }
      });
      
      res.status(201).json({
        success: true,
        message: 'User created successfully',
        user: responseData
      });

    } catch (error: any) {
      console.error('User creation error details:', error);
      console.error('Error stack:', error.stack);

      // Check for Prisma unique constraint errors
      const prismaCode = (error as any)?.code as string | undefined;
      const prismaMeta = (error as any)?.meta as any;

      if (prismaCode === 'P2002' || error instanceof Prisma.PrismaClientKnownRequestError) {
        const rawTarget = prismaMeta?.target;
        const targets: string[] = Array.isArray(rawTarget)
          ? rawTarget.filter((entry: unknown): entry is string => typeof entry === 'string')
          : typeof rawTarget === 'string'
            ? [rawTarget]
            : [];
        const normalizedTargets = targets.map(target => target.toLowerCase());

        const derived = deriveUniqueConstraintMessage(error);

        let message = derived || 'Duplicate value detected for a unique field.';
        if (!derived && normalizedTargets.length) {
          if (normalizedTargets.some(field => field.includes('uid'))) {
            message = 'UID already exists';
          } else if (normalizedTargets.some(field => field.includes('email'))) {
            message = 'Email already exists';
          } else if (normalizedTargets.some(field => field.includes('phone'))) {
            message = 'Phone number already exists';
          }
        }

        return res.status(409).json({
          success: false,
          error: message,
          details: targets.length ? targets : undefined
        });
      }

      const derivedMessage = deriveUniqueConstraintMessage(error);
      if (derivedMessage) {
        return res.status(409).json({
          success: false,
          error: derivedMessage
        });
      }

      const genericMessage = error instanceof Error
        ? error.message
        : 'Failed to create user due to an unknown error';

      res.status(500).json({
        success: false,
        error: genericMessage || 'Failed to create user',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Generate UID (superadmin only)
   */
  async generateUID(req: Request, res: Response) {
    try {
      console.log('UID generation request received');
      
      // Get the base start number from environment (no prefix, just numbers)
      const baseStart = process.env.UID_BASE_START || '00000';
      console.log('Base start:', baseStart);
      
      // Generate UID using database to avoid collisions and keep sequential ordering.
      // Strategy: fetch existing UIDs, pick the highest numeric UID and increment.
      const existing = await prisma.userLogin.findMany({ select: { uid: true } });

      const numericUids = existing
        .map(u => {
          const n = parseInt(u.uid, 10);
          return isNaN(n) ? null : n;
        })
        .filter((v): v is number => v !== null);

      let nextNumber = parseInt(baseStart, 10) || 0;
      if (numericUids.length > 0) {
        const highest = Math.max(...numericUids);
        if (highest >= nextNumber) nextNumber = highest + 1;
        else nextNumber = nextNumber + 1;
      }

      const formatted = nextNumber.toString().padStart(baseStart.length, '0');

      // Final collision check
      const exists = await prisma.userLogin.findFirst({ where: { uid: formatted } });
      if (exists) {
        // Try incrementing once more
        const retry = (nextNumber + 1).toString().padStart(baseStart.length, '0');
        return res.json({ success: true, uid: retry });
      }

      console.log('Generated UID:', formatted);
      res.json({ success: true, uid: formatted, message: 'Generated UID using database' });

    } catch (error: any) {
      console.error('UID generation error details:', error);
      console.error('Error stack:', error.stack);
      res.status(500).json({
        success: false,
        error: 'Failed to generate UID',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Check phone uniqueness (superadmin only)
   */
  async checkPhoneUniqueness(req: Request, res: Response) {
    try {
      const { phone } = req.query;

      if (!phone || typeof phone !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Phone number is required'
        });
      }

      // Check if phone already exists in database
      const existingUser = await prisma.userLogin.findFirst({
        where: {
          phone: phone.trim()
        }
      });

      res.json({
        success: true,
        exists: !!existingUser,
        phone: phone
      });

    } catch (error: any) {
      console.error('Phone uniqueness check error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to check phone uniqueness',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }

  /**
   * Get user roles (for dropdown)
   */
  async getRoles(req: Request, res: Response) {
    try {
      // Build roles list from enum to avoid duplicated/different sources of truth.
      const roleValues = Object.values(UserRoleEnum) as string[];

      // Provide human-friendly labels by capitalizing and basic descriptions.
      const descriptions: Record<string, string> = {
        student: 'Student accessing campus facilities',
        faculty: 'Teaching staff member',
        staff: 'Non-teaching staff member',
        admin: 'Department administrator',
        head: 'Department head or manager',
        executive: 'Executive level access',
        parent: 'Parent/guardian access',
        superadmin: 'System super administrator with full privileges'
      };

      const roles = roleValues.map(rv => ({ 
        value: rv, 
        label: rv.charAt(0).toUpperCase() + rv.slice(1), 
        description: descriptions[rv] || '' 
      }));

      res.json({ success: true, roles });
    } catch (error) {
      console.error('Roles fetch error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch roles'
      });
    }
  }

  /**
   * Get departments (for dropdown)
   */
  async getDepartments(req: Request, res: Response) {
    try {
      const departments = [
        'Computer Science Engineering',
        'Mechanical Engineering', 
        'Electrical Engineering',
        'Civil Engineering',
        'Electronics & Communication',
        'Business Administration',
        'Mathematics',
        'Physics',
        'Chemistry',
        'English',
        'Administration',
        'IT Department',
        'Library',
        'Sports',
        'Hostel Management'
      ];

      res.json({
        success: true,
        departments: departments.map(dept => ({ value: dept, label: dept }))
      });
    } catch (error) {
      console.error('Departments fetch error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch departments'
      });
    }
  }

  /**
   * List all users (superadmin only)
   */
  async listUsers(req: Request, res: Response) {
    try {
      const users = await prisma.userLogin.findMany({
        select: {
          id: true,
          uid: true,
          email: true,
          phone: true,
          role: true,
          status: true,
          createdAt: true,
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              displayName: true,
              designation: true,
              empId: true,
              department: {
                select: {
                  departmentName: true
                }
              }
            }
          },
          studentLogin: {
            select: {
              firstName: true,
              lastName: true,
              middleName: true,
              displayName: true,
              registrationNo: true,
              program: {
                select: {
                  programName: true,
                  department: {
                    select: {
                      departmentName: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' }
      });

      res.json({
        success: true,
        users
      });
    } catch (error) {
      console.error('Users list error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users'
      });
    }
  }

  /**
   * Update user status (superadmin only)
   */
  async updateUserStatus(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { status } = req.body;

      if (!['active', 'inactive'].includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid status. Must be "active" or "inactive"'
        });
      }

      // Get current state for audit
      const existingUser = await prisma.userLogin.findUnique({
        where: { id: userId },
        select: { id: true, uid: true, status: true }
      });

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      const updatedUser = await prisma.userLogin.update({
        where: { id: userId },
        data: { status },
        select: {
          id: true,
          uid: true,
          status: true,
          employeeDetails: {
            select: { displayName: true }
          }
        }
      });

      // Audit log: Status change
      await auditStatusChange(
        req,
        'user',
        userId,
        { status: existingUser.status },
        { status: updatedUser.status },
        status === 'active' ? 'enable' : 'disable'
      );

      res.json({
        success: true,
        message: `User status updated to ${status}`,
        user: updatedUser
      });
    } catch (error) {
      console.error('User status update error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update user status'
      });
    }
  }

  /**
   * Update user role (superadmin only)
   */
  async updateUserRole(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { role } = req.body;

      // Validate role
      if (!Object.values(UserRoleEnum).includes(role as UserRoleEnum)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid role'
        });
      }

      // Get current state for audit
      const existingUser = await prisma.userLogin.findUnique({
        where: { id: userId },
        select: { id: true, uid: true, role: true }
      });

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      const updatedUser = await prisma.userLogin.update({
        where: { id: userId },
        data: { role: role as UserRoleEnum },
        select: {
          id: true,
          uid: true,
          role: true,
          employeeDetails: {
            select: { displayName: true }
          }
        }
      });

      // Audit log: Role change
      await auditUpdate(
        req,
        'user',
        userId,
        { role: existingUser.role },
        { role: updatedUser.role },
        { changeType: 'role_change' }
      );

      res.json({
        success: true,
        message: `User role updated to ${role}`,
        user: updatedUser
      });
    } catch (error) {
      console.error('User role update error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update user role'
      });
    }
  }

  /**
   * Reset user password (superadmin only)
   */
  async resetUserPassword(req: Request, res: Response) {
    try {
      const { userId } = req.params;
      const { newPassword } = req.body;

      // Validate password is provided
      if (!newPassword || typeof newPassword !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'New password is required'
        });
      }

      // Validate password length
      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Password must be at least 6 characters long'
        });
      }

      // Verify user exists
      const existingUser = await prisma.userLogin.findUnique({
        where: { id: userId },
        select: { id: true, uid: true }
      });

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Hash the new password
      const passwordHash = await bcrypt.hash(newPassword, 12);

      const updatedUser = await prisma.userLogin.update({
        where: { id: userId },
        data: { passwordHash },
        select: {
          id: true,
          uid: true,
          employeeDetails: {
            select: { displayName: true }
          }
        }
      });

      // Audit log: Password reset (DO NOT log the actual password)
      await auditAuth(req, 'password_reset', userId, 'success', undefined, {
        resetBy: (req as any).user?.id,
        targetUserId: userId,
      });

      res.json({
        success: true,
        message: 'Password reset successfully',
        user: updatedUser
      });
    } catch (error) {
      console.error('Password reset error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reset password'
      });
    }
  }

  /**
   * Delete user (superadmin only)
   */
  async deleteUser(req: Request, res: Response) {
    try {
      const { userId } = req.params;

      // Check if user exists and is not a superadmin
      const user = await prisma.userLogin.findUnique({
        where: { id: userId },
        select: { id: true, role: true, uid: true, email: true, status: true }
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      if (user.role === 'superadmin') {
        return res.status(403).json({
          success: false,
          error: 'Cannot delete superadmin users'
        });
      }

      // Delete user and related employee details (cascade should handle this)
      await prisma.userLogin.delete({
        where: { id: userId }
      });

      // Audit log: User deletion
      await auditDelete(req, 'user', userId, {
        uid: user.uid,
        email: user.email,
        role: user.role,
        status: user.status,
      });

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      console.error('User deletion error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete user'
      });
    }
  }

  /**
   * Get all users with pagination and filters
   */
  async getUsers(req: AuthenticatedRequest, res: Response) {
    try {
      const {
        page = 1,
        limit = 10,
        role,
        search,
        department,
        status,
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      // Build where clause
      const where: any = {};

      if (role) {
        where.role = role;
      }

      if (status) {
        where.status = status;
      }

      if (search) {
        where.OR = [
          { uid: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } },
          { phone: { contains: search as string, mode: 'insensitive' } },
          { 
            employeeDetails: {
              OR: [
                { firstName: { contains: search as string, mode: 'insensitive' } },
                { lastName: { contains: search as string, mode: 'insensitive' } },
                { displayName: { contains: search as string, mode: 'insensitive' } },
                { empId: { contains: search as string, mode: 'insensitive' } },
              ]
            }
          },
        ];
      }

      if (department) {
        where.employeeDetails = {
          department: department,
        };
      }

      // For staff users, they can view users in their department (if department management is implemented)
      if (req.user && req.user.role === UserRole.STAFF) {
        // Note: Will need to get user's department from employeeDetails or user departments
        where.employeeDetails = {
          ...where.employeeDetails,
          // TODO: Get current user's department from their employeeDetails
        };
      }

      const [users, total] = await Promise.all([
        prisma.userLogin.findMany({
          where,
          skip,
          take: limitNum,
          select: {
            id: true,
            uid: true,
            email: true,
            role: true,
            status: true,
            lastLoginAt: true,
            createdAt: true,
            updatedAt: true,
            employeeDetails: {
              include: {
                cards: {
                  where: { status: CardStatusEnum.active },
                  take: 1,
                  orderBy: { createdAt: 'desc' },
                },
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        }),
        prisma.userLogin.count({ where }),
      ]);

      const totalPages = Math.ceil(total / limitNum);

      res.json({
        success: true,
        data: users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages,
        },
      });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Get user by ID
   */
  async getUserById(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;

      const user = await prisma.userLogin.findUnique({
        where: { id },
        select: {
          id: true,
          uid: true,
          email: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          employeeDetails: {
            include: {
              cards: {
                where: { status: CardStatusEnum.active },
                orderBy: { createdAt: 'desc' },
              },
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found',
        });
      }

      // Check access permissions
      if (
        req.user?.role !== UserRole.SUPER_ADMIN &&
        req.user?.role !== UserRole.ADMIN &&
        req.user?.id !== id
        // TODO: Fix department comparison
        // && req.user?.employeeDetails?.department !== user.employeeDetails?.departmentId
      ) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Update user
   */
  async updateUser(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      
      console.log(`Updating user ${id} with data:`, updateData);

      // Find the user first
      const existingUser = await prisma.userLogin.findUnique({
        where: { id },
        include: {
          employeeDetails: true
        }
      });

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Check permissions
      if (
        req.user?.role !== UserRole.SUPER_ADMIN &&
        req.user?.role !== UserRole.ADMIN &&
        req.user?.id !== id
      ) {
        return res.status(403).json({
          success: false,
          error: 'Access denied',
        });
      }

      // Prepare user update data
      const userUpdateData: any = {};
      
      if (updateData.email !== undefined) userUpdateData.email = updateData.email;
      if (updateData.phone !== undefined) userUpdateData.phone = updateData.phone;
      if (updateData.role !== undefined && req.user?.role === UserRole.SUPER_ADMIN) {
        userUpdateData.role = updateData.role;
      }
      if (updateData.status !== undefined && req.user?.role === UserRole.SUPER_ADMIN) {
        userUpdateData.status = updateData.status;
      }

      // Prepare employee details update data
      const employeeUpdateData: any = {};
      if (updateData.firstName !== undefined) employeeUpdateData.firstName = updateData.firstName;
      if (updateData.lastName !== undefined) employeeUpdateData.lastName = updateData.lastName;
      if (updateData.designation !== undefined) employeeUpdateData.designation = updateData.designation;
      if (updateData.empId !== undefined) employeeUpdateData.empId = updateData.empId;

      // Update displayName if firstName or lastName changed
      if (updateData.firstName !== undefined || updateData.lastName !== undefined) {
        const firstName = updateData.firstName || existingUser.employeeDetails?.firstName;
        const lastName = updateData.lastName || existingUser.employeeDetails?.lastName;
        employeeUpdateData.displayName = `${firstName} ${lastName || ''}`.trim();
      }

      // Update user and employee details
      const updatedUser = await prisma.userLogin.update({
        where: { id },
        data: {
          ...userUpdateData,
          updatedAt: new Date(),
          ...(Object.keys(employeeUpdateData).length > 0 && {
            employeeDetails: {
              update: employeeUpdateData
            }
          })
        },
        include: {
          employeeDetails: true
        }
      });

      console.log(`User ${id} updated successfully`);

      // Audit log: User update
      await auditUpdate(
        req,
        'user',
        id,
        {
          email: existingUser.email,
          phone: existingUser.phone,
          role: existingUser.role,
          status: existingUser.status,
          employeeDetails: existingUser.employeeDetails ? {
            firstName: existingUser.employeeDetails.firstName,
            lastName: existingUser.employeeDetails.lastName,
            designation: existingUser.employeeDetails.designation,
          } : null,
        },
        {
          email: updatedUser.email,
          phone: updatedUser.phone,
          role: updatedUser.role,
          status: updatedUser.status,
          employeeDetails: updatedUser.employeeDetails ? {
            firstName: updatedUser.employeeDetails.firstName,
            lastName: updatedUser.employeeDetails.lastName,
            designation: updatedUser.employeeDetails.designation,
          } : null,
        }
      );

      res.json({
        success: true,
        message: 'User updated successfully',
        data: updatedUser
      });

    } catch (error: any) {
      console.error('User update error:', error);
      
      if (error.code === 'P2002') {
        return res.status(400).json({
          success: false,
          error: 'Email already exists'
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to update user',
        details: error.message
      });
    }
  }

  /**
   * Generate random password
   */
  async generatePassword(req: Request, res: Response) {
    try {
      const password = generateRandomPassword();
      
      res.json({
        success: true,
        data: {
          password
        }
      });
    } catch (error) {
      console.error('Generate password error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate password',
      });
    }
  }
}