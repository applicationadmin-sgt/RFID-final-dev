import { Request, Response } from 'express';
import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { 
  auditCreate, 
  auditUpdate, 
  auditApprove, 
  auditReject, 
  auditUpload,
  auditCardOperation 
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

  if (fields.some((field) => field.includes('uid') || field.includes('empid'))) {
    return 'UID / Employee ID already exists';
  }
  if (fields.some((field) => field.includes('email'))) {
    return 'Email already exists';
  }
  if (fields.some((field) => field.includes('phone'))) {
    return 'Phone number already exists';
  }

  return 'Duplicate value detected for a unique field.';
};

export class StaffController {
  private hasPermission(user: any, permission: string): boolean {
    if (user.role === 'superadmin') return true;
    if (!user.departmentPermissions || !Array.isArray(user.departmentPermissions)) return false;
    return user.departmentPermissions.some((deptPerm: any) => {
      const perms = deptPerm.permissions;
      if (!perms) return false;
      if (Array.isArray(perms)) return perms.includes(permission);
      if (typeof perms === 'object') return !!perms[permission];
      return false;
    });
  }

  async createStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.hasPermission(user, 'staff_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to add staff'
        });
      }

      const { firstName, lastName, empId, email, phone, departmentId, designation, address, bloodGroup, joiningDate } = req.body;

      if (!firstName || !empId || !email || !phone) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields'
        });
      }

      // Check for existing employee
      const existing = await prisma.employeeDetails.findFirst({
        where: { empId }
      });

      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'Employee ID already exists'
        });
      }

      // Create employee and user login in transaction
      // Auto-approve if created by superadmin
      const isSuperAdmin = user.role === 'superadmin';
      const accountStatus = isSuperAdmin ? 'active' : 'inactive';
      const entryStatus = isSuperAdmin ? 'approved' : 'pending';
      
      const result = await prisma.$transaction(async (tx) => {
        const hashedPassword = await bcrypt.hash(phone, 10);
        const uid = empId.trim(); // Use employee ID as UID
        
        const userLogin = await tx.userLogin.create({
          data: {
            uid,
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            passwordHash: hashedPassword,
            role: 'staff',
            status: accountStatus
          }
        });

        const employee = await tx.employeeDetails.create({
          data: {
            userLoginId: userLogin.id,
            firstName: firstName.trim(),
            lastName: lastName?.trim() || null,
            empId: empId.trim(),
            departmentId: departmentId || null,
            designation,
            address: address?.trim() || null,
            bloodGroup: bloodGroup?.trim() || null,
            joinDate: joiningDate ? new Date(joiningDate) : null,
            isActive: isSuperAdmin,
            createdBy: user.id
          }
        });

        const hrDetails = await tx.hrNonTeachingStaffDetails.create({
          data: {
            employeeId: employee.id,
            metadata: {
              dataEntryStatus: entryStatus,
              createdBy: user.id,
              createdAt: new Date().toISOString(),
              autoApprovedBySuperadmin: isSuperAdmin,
              approvedBy: isSuperAdmin ? user.id : null,
              approvedAt: isSuperAdmin ? new Date().toISOString() : null,
              ...(isSuperAdmin && { photoCaptureAllowed: true }),
              ...(!isSuperAdmin && { photoCaptureAllowed: false }),
              cardPrintAllowed: false
            }
          }
        });

        // Create role entry to mark this employee as belonging to HR Non-Teaching department
        await tx.hrNonTeachingStaffRoles.create({
          data: {
            employeeId: employee.id,
            title: 'Staff',
            canViewAll: false,
            canModifyAll: false
          }
        });

        return { employee, userLogin, hrDetails };
      });

      // Audit log for staff creation
      await auditCreate(req, 'staff', result.employee.id, {
        empId: result.employee.empId,
        firstName: result.employee.firstName,
        lastName: result.employee.lastName,
        designation: result.employee.designation,
        status: entryStatus,
        autoApproved: isSuperAdmin
      }).catch(err => console.error('[Audit] Failed to log staff creation:', err));

      res.status(201).json({
        success: true,
        message: isSuperAdmin 
          ? 'Staff added and approved successfully.'
          : 'Staff added successfully. Entry is pending approval.',
        data: result.employee
      });
    } catch (error) {
      console.error('Error adding staff:', error);

      // Prisma errors don't always survive `instanceof` checks reliably across build/runtime boundaries.
      // Detect by `code` as well so we can always return a specific, user-friendly error.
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

        // Also try to derive from the raw message if meta.target isn't present.
        const derived = deriveUniqueConstraintMessage(error);

        let message = derived || 'Duplicate value detected for a unique field.';
        if (!derived && normalizedTargets.length) {
          if (normalizedTargets.some(field => field.includes('uid') || field.includes('empid'))) {
            message = 'UID / Employee ID already exists';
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

      // Foreign key constraint (e.g. invalid departmentId) and other known Prisma errors
      if (prismaCode === 'P2003') {
        return res.status(400).json({
          success: false,
          error: 'Invalid reference data (one of the provided IDs does not exist).'
        });
      }

      const genericMessage = error instanceof Error
        ? error.message
        : 'Failed to add staff due to an unknown error';

      res.status(500).json({
        success: false,
        error: genericMessage || 'Failed to add staffff',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async updateStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      if (!this.hasPermission(user, 'staff_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to edit staff'
        });
      }

      const { firstName, lastName, email, phone, designation, address, bloodGroup, joiningDate } = req.body;

      // Get existing data for audit
      const existingEmployee = await prisma.employeeDetails.findUnique({ where: { id } });

      const employee = await prisma.employeeDetails.update({
        where: { id },
        data: {
          firstName: firstName?.trim(),
          lastName: lastName?.trim(),
          designation,
          address: address?.trim(),
          bloodGroup: bloodGroup?.trim(),
          ...(joiningDate !== undefined && { joinDate: joiningDate ? new Date(joiningDate) : null })
        }
      });

      // Audit log for staff update
      await auditUpdate(req, 'staff', id,
        { firstName: existingEmployee?.firstName, lastName: existingEmployee?.lastName, designation: existingEmployee?.designation },
        { firstName: employee.firstName, lastName: employee.lastName, designation: employee.designation }
      ).catch(err => console.error('[Audit] Failed to log staff update:', err));

      res.json({
        success: true,
        message: 'Staff updated successfully',
        data: employee
      });
    } catch (error) {
      console.error('Error updating staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update staff'
      });
    }
  }

  async searchStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { empId } = req.query;

      if (!this.hasPermission(user, 'staff_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to search staff'
        });
      }

      const employee = await prisma.employeeDetails.findFirst({
        where: { empId: empId as string },
        include: {
          userLogin: true,
          department: true,
          hrNonTeachingStaffDetails: { take: 1 }
        }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      res.json({
        success: true,
        data: employee
      });
    } catch (error) {
      console.error('Error searching staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search staff'
      });
    }
  }

  async getPendingStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.hasPermission(user, 'approve_staff_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view pending approvals'
        });
      }

      const staff = await prisma.hrNonTeachingStaffDetails.findMany({
        where: {
          metadata: {
            path: ['dataEntryStatus'],
            equals: 'pending'
          }
        },
        include: {
          employee: {
            include: {
              userLogin: true,
              department: true
            }
          }
        }
      });

      res.json({
        success: true,
        data: staff
      });
    } catch (error) {
      console.error('Error fetching pending staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch pending staff'
      });
    }
  }

  async approveStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      if (!this.hasPermission(user, 'approve_staff_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to approve staff'
        });
      }

      const employee = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId: id },
        include: { employee: true }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      await prisma.hrNonTeachingStaffDetails.update({
        where: { id: employee.id },
        data: {
          metadata: {
            dataEntryStatus: 'approved',
            dataApprovedById: user.id,
            dataApprovedAt: new Date().toISOString()
          }
        }
      });

      await prisma.employeeDetails.update({
        where: { id },
        data: { isActive: true }
      });

      if (employee.employee.userLoginId) {
        await prisma.userLogin.update({
          where: { id: employee.employee.userLoginId },
          data: { status: 'active' }
        });
      }

      // Audit log for staff approval
      await auditApprove(req, 'staff', id,
        { dataEntryStatus: 'pending' },
        { dataEntryStatus: 'approved', approvedBy: user.id }
      ).catch(err => console.error('[Audit] Failed to log staff approval:', err));

      res.json({
        success: true,
        message: 'Staff approved successfully'
      });
    } catch (error) {
      console.error('Error approving staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve staff'
      });
    }
  }

  async rejectStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      const { reason } = req.body;
      
      if (!this.hasPermission(user, 'approve_staff_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to reject staff'
        });
      }

      const existing = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId: id }
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      await prisma.hrNonTeachingStaffDetails.update({
        where: { id: existing.id },
        data: {
          metadata: {
            dataEntryStatus: 'rejected',
            dataApprovedById: user.id,
            dataApprovedAt: new Date().toISOString(),
            rejectionReason: reason
          }
        }
      });

      // Audit log for staff rejection
      await auditReject(req, 'staff', id,
        { dataEntryStatus: 'pending' },
        { dataEntryStatus: 'rejected', rejectionReason: reason, rejectedBy: user.id }
      ).catch(err => console.error('[Audit] Failed to log staff rejection:', err));

      res.json({
        success: true,
        message: 'Staff entry rejected successfully'
      });
    } catch (error) {
      console.error('Error rejecting staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject staff'
      });
    }
  }

  async getApprovedStaff(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      const staff = await prisma.hrNonTeachingStaffDetails.findMany({
        where: {
          metadata: {
            path: ['dataEntryStatus'],
            equals: 'approved'
          }
        },
        include: {
          employee: {
            include: {
              userLogin: true,
              department: true
            }
          }
        }
      });

      res.json({
        success: true,
        data: staff
      });
    } catch (error) {
      console.error('Error fetching approved staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch approved staff'
      });
    }
  }

  async uploadPhoto(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      if (!(req as any).file) {
        return res.status(400).json({
          success: false,
          error: 'No photo file uploaded'
        });
      }

      const employee = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId: id },
        include: { employee: true }
      });

      if (!employee) {
        fs.unlinkSync((req as any).file.path);
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      const photoPath = `uploads/staff-photos/${(req as any).file.filename}`;
      
      await prisma.hrNonTeachingStaffDetails.update({
        where: { id: employee.id },
        data: {
          metadata: {
            ...(employee.metadata as any),
            photoPath,
            photoCapturedAt: new Date().toISOString(),
            photoCapturedBy: user.id,
            cardPrintAllowed: true
          }
        }
      });

      await prisma.employeeDetails.update({
        where: { id },
        data: {
          photo: (req as any).file.filename,
          photoS3Key: photoPath
        }
      });

      // Create card if doesn't exist
      const existingCard = await prisma.card.findFirst({
        where: { employeeId: id }
      });

      if (!existingCard) {
        await prisma.card.create({
          data: {
            cardHolderType: 'staff',
            employeeId: id,
            isPrinted: false,
            status: 'active'
          }
        });
      }

      // Audit log for photo upload
      await auditUpload(req, 'staff', id, {
        filename: (req as any).file.filename,
        photoPath
      }).catch(err => console.error('[Audit] Failed to log staff photo upload:', err));

      res.json({
        success: true,
        message: 'Photo uploaded successfully',
        data: { photoPath }
      });
    } catch (error) {
      if ((req as any).file && fs.existsSync((req as any).file.path)) {
        fs.unlinkSync((req as any).file.path);
      }
      console.error('Error uploading staff photo:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload photo'
      });
    }
  }

  async getStaffById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const employee = await prisma.employeeDetails.findUnique({
        where: { id },
        include: {
          userLogin: true,
          department: true,
          hrNonTeachingStaffDetails: true
        }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      res.json({
        success: true,
        data: employee
      });
    } catch (error) {
      console.error('Error fetching staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch staff'
      });
    }
  }

  async listStaff(req: Request, res: Response) {
    try {
      const { search = '', dataEntryStatus = '', page = '1', limit = '10' } = req.query;
      const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

      const where: any = {};
      
      if (search) {
        where.OR = [
          { firstName: { contains: search as string, mode: 'insensitive' } },
          { lastName: { contains: search as string, mode: 'insensitive' } },
          { displayName: { contains: search as string, mode: 'insensitive' } },
          { empId: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      const staff = await prisma.hrNonTeachingStaffDetails.findMany({
        where: {
          employee: where,
          ...(dataEntryStatus && {
            metadata: {
              path: ['dataEntryStatus'],
              equals: dataEntryStatus
            }
          })
        },
        include: {
          employee: {
            include: {
              department: {
                select: {
                  id: true,
                  departmentName: true
                }
              },
              cards: {
                select: {
                  id: true,
                  isPrinted: true,
                  issuedAt: true,
                  status: true
                }
              }
            }
          }
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' }
      });

      const formattedStaff = staff.map((s: any) => ({
        id: s.id,
        employeeId: s.employee.empId,
        firstName: s.employee.firstName,
        lastName: s.employee.lastName,
        displayName: s.employee.displayName,
        email: s.employee.email,
        phone: s.employee.phone,
        designation: s.employee.designation,
        photoPath: s.employee.photo,
        metadata: s.metadata,
        createdAt: s.createdAt,
        isPrinted: s.employee.cards && s.employee.cards.length > 0 ? s.employee.cards.some((card: any) => card.isPrinted) : false,
        issuedAt: s.employee.cards && s.employee.cards.length > 0 ? s.employee.cards.find((card: any) => card.issuedAt)?.issuedAt : null,
        employee: {
          department: s.employee.department
        }
      }));

      res.json({
        success: true,
        data: {
          staff: formattedStaff,
          page: parseInt(page as string),
          limit: parseInt(limit as string)
        }
      });
    } catch (error) {
      console.error('Error listing staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch staff'
      });
    }
  }

  async getStats(req: Request, res: Response) {
    try {
      // Get all staff details with cards to calculate stats
      const allStaff = await prisma.hrNonTeachingStaffDetails.findMany({
        select: {
          metadata: true,
          employee: {
            select: {
              cards: {
                select: {
                  isPrinted: true
                }
              }
            }
          }
        }
      });

      let pending = 0;
      let approved = 0;
      let rejected = 0;
      let readyForPhoto = 0;
      let readyForPrinting = 0;
      let completed = 0;

      allStaff.forEach((staff: any) => {
        const meta = staff.metadata || {};
        const status = meta.dataEntryStatus;
        const photoPath = meta.photoPath;
        const isPrinted = staff.employee?.cards?.some((card: any) => card.isPrinted) || false;

        if (status === 'pending') pending++;
        if (status === 'approved') approved++;
        if (status === 'rejected') rejected++;
        if (status === 'approved' && !photoPath) readyForPhoto++;
        if (status === 'approved' && photoPath && !isPrinted) readyForPrinting++;
        if (isPrinted) completed++;
      });

      res.json({
        success: true,
        data: {
          pending,
          approved,
          rejected,
          readyForPhoto,
          readyForPrinting,
          completed
        }
      });
    } catch (error) {
      console.error('Error fetching staff stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch stats'
      });
    }
  }

  /**
   * Issue card to staff
   */
  async issueCard(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id: staffId } = req.params;

      console.log('POST /api/staff/:id/issue-card - Staff ID:', staffId);
      console.log('User:', user);

      // Check if user has permission
      if (!this.hasPermission(user, 'card_printing') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to issue cards'
        });
      }

      // Find the staff record
      const staff = await prisma.hrNonTeachingStaffDetails.findUnique({
        where: { id: staffId },
        include: {
          employee: {
            include: {
              department: true
            }
          }
        }
      });

      if (!staff || !staff.employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      const employee = staff.employee;

      // Find the staff's card
      const card = await prisma.card.findFirst({
        where: {
          employeeId: employee.id,
          cardHolderType: 'staff'
        }
      });

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found for this staff'
        });
      }

      // Check if card is already issued
      if (card.issuedAt) {
        return res.status(400).json({
          success: false,
          error: 'Card has already been issued'
        });
      }

      // Check if card is printed
      if (!card.isPrinted) {
        return res.status(400).json({
          success: false,
          error: 'Card must be printed before it can be issued'
        });
      }

      // Update card with issuedBy and issuedAt
      const updatedCard = await prisma.card.update({
        where: { id: card.id },
        data: {
          issuedById: user.id,
          issuedAt: new Date()
        }
      });

      // Audit log using centralized service
      await auditCardOperation(req, 'issue', card.id,
        { issuedAt: null },
        { issuedAt: updatedCard.issuedAt, issuedBy: user.id },
        {
          cardId: card.id,
          staffId: staffId,
          employeeId: employee.id,
          staffName: employee.displayName || `${employee.firstName} ${employee.lastName}`
        }
      ).catch(err => console.error('[Audit] Failed to log card issue:', err));

      console.log(`✅ Card issued to staff: ${employee.displayName || `${employee.firstName} ${employee.lastName}`} by user: ${user.uid}`);

      res.json({
        success: true,
        message: 'Card issued successfully',
        data: {
          cardId: updatedCard.id,
          issuedAt: updatedCard.issuedAt,
          issuedBy: user.uid
        }
      });
    } catch (error: any) {
      console.error('Error issuing card:', error);
      res.status(500).json({ success: false, error: 'Failed to issue card' });
    }
  }

  /**
   * Reprint card for staff (set isPrinted=false so it returns to printing queue)
   */
  async reprintCard(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id: staffId } = req.params;

      if (!this.hasPermission(user, 'card_printing') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to reprint cards'
        });
      }

      const staff = await prisma.hrNonTeachingStaffDetails.findUnique({
        where: { id: staffId },
        include: {
          employee: true
        }
      });

      if (!staff || !staff.employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      const card = await prisma.card.findFirst({
        where: {
          employeeId: staff.employee.id,
          cardHolderType: 'staff'
        }
      });

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found for this staff'
        });
      }

      const updatedCard = await prisma.card.update({
        where: { id: card.id },
        data: {
          isPrinted: false
        }
      });

      await auditCardOperation(req, 'reissue', card.id,
        { isPrinted: card.isPrinted },
        { isPrinted: updatedCard.isPrinted },
        {
          staffId,
          employeeId: staff.employee.id,
          staffName: staff.employee.displayName || `${staff.employee.firstName} ${staff.employee.lastName}`,
          reason: 'manual_reprint'
        }
      ).catch((err) => console.error('[Audit] Failed to log staff card reprint:', err));

      return res.json({
        success: true,
        message: 'Card moved back to printing queue',
        data: {
          cardId: updatedCard.id,
          isPrinted: updatedCard.isPrinted
        }
      });
    } catch (error: any) {
      console.error('Error reprinting staff card:', error);
      return res.status(500).json({ success: false, error: 'Failed to reprint card' });
    }
  }
}

