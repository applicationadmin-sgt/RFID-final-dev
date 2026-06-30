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

export class FacultyController {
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

  async createFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.hasPermission(user, 'staff_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to add faculty'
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
            role: 'faculty',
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

        const hrDetails = await tx.hrTeachingStaffDetails.create({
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

        // Create role entry to mark this employee as belonging to HR Teaching department
        await tx.hrTeachingStaffRoles.create({
          data: {
            employeeId: employee.id,
            title: 'Faculty',
            canViewAll: false,
            canModifyAll: false
          }
        });

        return { employee, userLogin, hrDetails };
      });

      // Audit log for faculty creation
      await auditCreate(req, 'faculty', result.employee.id, {
        empId: result.employee.empId,
        firstName: result.employee.firstName,
        lastName: result.employee.lastName,
        designation: result.employee.designation,
        status: entryStatus,
        autoApproved: isSuperAdmin
      }).catch(err => console.error('[Audit] Failed to log faculty creation:', err));

      res.status(201).json({
        success: true,
        message: isSuperAdmin 
          ? 'Faculty added and approved successfully.'
          : 'Faculty added successfully. Entry is pending approval.',
        data: result.employee
      });
    } catch (error) {
      console.error('Error adding faculty:', error);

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
        : 'Failed to add faculty due to an unknown error';

      res.status(500).json({
        success: false,
        error: genericMessage || 'Failed to add faculty',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  async updateFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      if (!this.hasPermission(user, 'staff_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to edit faculty'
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

      // Audit log for faculty update
      await auditUpdate(req, 'faculty', id,
        { firstName: existingEmployee?.firstName, lastName: existingEmployee?.lastName, designation: existingEmployee?.designation },
        { firstName: employee.firstName, lastName: employee.lastName, designation: employee.designation }
      ).catch(err => console.error('[Audit] Failed to log faculty update:', err));

      res.json({
        success: true,
        message: 'Faculty updated successfully',
        data: employee
      });
    } catch (error) {
      console.error('Error updating faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update faculty'
      });
    }
  }

  async searchFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { empId } = req.query;

      if (!this.hasPermission(user, 'staff_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to search faculty'
        });
      }

      const employee = await prisma.employeeDetails.findFirst({
        where: { empId: empId as string },
        include: {
          userLogin: true,
          department: true,
          hrTeachingStaffDetails: { take: 1 }
        }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      res.json({
        success: true,
        data: employee
      });
    } catch (error) {
      console.error('Error searching faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search faculty'
      });
    }
  }

  async getPendingFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      if (!this.hasPermission(user, 'approve_staff_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view pending approvals'
        });
      }

      const faculty = await prisma.hrTeachingStaffDetails.findMany({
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
        data: faculty
      });
    } catch (error) {
      console.error('Error fetching pending faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch pending faculty'
      });
    }
  }

  async approveFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      if (!this.hasPermission(user, 'approve_staff_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to approve faculty'
        });
      }

      const employee = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId: id },
        include: { employee: true }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      await prisma.hrTeachingStaffDetails.update({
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

      // Audit log for faculty approval
      await auditApprove(req, 'faculty', id,
        { dataEntryStatus: 'pending' },
        { dataEntryStatus: 'approved', approvedBy: user.id }
      ).catch(err => console.error('[Audit] Failed to log faculty approval:', err));

      res.json({
        success: true,
        message: 'Faculty approved successfully'
      });
    } catch (error) {
      console.error('Error approving faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve faculty'
      });
    }
  }

  async rejectFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      const { reason } = req.body;
      
      if (!this.hasPermission(user, 'approve_staff_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to reject faculty'
        });
      }

      const existing = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId: id }
      });

      if (!existing) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      await prisma.hrTeachingStaffDetails.update({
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

      // Audit log for faculty rejection
      await auditReject(req, 'faculty', id,
        { dataEntryStatus: 'pending' },
        { dataEntryStatus: 'rejected', rejectionReason: reason, rejectedBy: user.id }
      ).catch(err => console.error('[Audit] Failed to log faculty rejection:', err));

      res.json({
        success: true,
        message: 'Faculty entry rejected successfully'
      });
    } catch (error) {
      console.error('Error rejecting faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject faculty'
      });
    }
  }

  async getApprovedFaculty(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      const faculty = await prisma.hrTeachingStaffDetails.findMany({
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
        data: faculty
      });
    } catch (error) {
      console.error('Error fetching approved faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch approved faculty'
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

      const employee = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId: id },
        include: { employee: true }
      });

      if (!employee) {
        fs.unlinkSync((req as any).file.path);
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      const photoPath = `uploads/faculty-photos/${(req as any).file.filename}`;
      
      await prisma.hrTeachingStaffDetails.update({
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
            cardHolderType: 'faculty',
            employeeId: id,
            isPrinted: false,
            status: 'active'
          }
        });
      }

      // Audit log for photo upload
      await auditUpload(req, 'faculty', id, {
        filename: (req as any).file.filename,
        photoPath
      }).catch(err => console.error('[Audit] Failed to log faculty photo upload:', err));

      res.json({
        success: true,
        message: 'Photo uploaded successfully',
        data: { photoPath }
      });
    } catch (error) {
      if ((req as any).file && fs.existsSync((req as any).file.path)) {
        fs.unlinkSync((req as any).file.path);
      }
      console.error('Error uploading faculty photo:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload photo'
      });
    }
  }

  async getFacultyById(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const employee = await prisma.employeeDetails.findUnique({
        where: { id },
        include: {
          userLogin: true,
          department: true,
          hrTeachingStaffDetails: true
        }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      res.json({
        success: true,
        data: employee
      });
    } catch (error) {
      console.error('Error fetching faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty'
      });
    }
  }

  async listFaculties(req: Request, res: Response) {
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

      const faculties = await prisma.hrTeachingStaffDetails.findMany({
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
                  status: true,
                  issuedAt: true,
                  issuedById: true
                }
              }
            }
          }
        },
        skip,
        take: parseInt(limit as string),
        orderBy: { createdAt: 'desc' }
      });

      const formattedFaculties = faculties.map((f: any) => ({
        id: f.id,
        employeeId: f.employee.empId,
        firstName: f.employee.firstName,
        lastName: f.employee.lastName,
        displayName: f.employee.displayName,
        email: f.employee.email,
        phone: f.employee.phone,
        designation: f.employee.designation,
        photoPath: f.employee.photoPath,
        metadata: f.metadata,
        createdAt: f.createdAt,
        isPrinted: f.employee.cards && f.employee.cards.length > 0 ? f.employee.cards.some((card: any) => card.isPrinted) : false,
        issuedAt: f.employee.cards?.find((card: any) => card.isPrinted)?.issuedAt || null,
        employee: {
          department: f.employee.department
        }
      }));

      res.json({
        success: true,
        data: {
          faculties: formattedFaculties,
          page: parseInt(page as string),
          limit: parseInt(limit as string)
        }
      });
    } catch (error) {
      console.error('Error listing faculties:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculties'
      });
    }
  }

  async getStats(req: Request, res: Response) {
    try {
      // Get all faculty details with cards to calculate stats
      const allFaculty = await prisma.hrTeachingStaffDetails.findMany({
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

      allFaculty.forEach((faculty: any) => {
        const meta = faculty.metadata || {};
        const status = meta.dataEntryStatus;
        const photoPath = meta.photoPath;
        const isPrinted = faculty.employee?.cards?.some((card: any) => card.isPrinted) || false;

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
      console.error('Error fetching faculty stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch stats'
      });
    }
  }

  /**
   * Issue card to faculty
   */
  async issueCard(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id: facultyId } = req.params;

      console.log('POST /api/faculty/:id/issue-card - Faculty ID:', facultyId);
      console.log('User:', user);

      // Check if user has permission
      if (!this.hasPermission(user, 'card_printing') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to issue cards'
        });
      }

      // Find the faculty record
      const faculty = await prisma.hrTeachingStaffDetails.findUnique({
        where: { id: facultyId },
        include: {
          employee: {
            include: {
              department: true
            }
          }
        }
      });

      if (!faculty || !faculty.employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      const employee = faculty.employee;

      // Find the faculty's card
      const card = await prisma.card.findFirst({
        where: {
          employeeId: employee.id,
          cardHolderType: 'faculty'
        }
      });

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found for this faculty'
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
          facultyId: facultyId,
          employeeId: employee.id,
          facultyName: employee.displayName || `${employee.firstName} ${employee.lastName}`
        }
      ).catch(err => console.error('[Audit] Failed to log card issue:', err));

      console.log(`✅ Card issued to faculty: ${employee.displayName || `${employee.firstName} ${employee.lastName}`} by user: ${user.uid}`);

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
   * Reprint card for faculty (set isPrinted=false so it returns to printing queue)
   */
  async reprintCard(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id: facultyId } = req.params;

      if (!this.hasPermission(user, 'card_printing') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to reprint cards'
        });
      }

      const faculty = await prisma.hrTeachingStaffDetails.findUnique({
        where: { id: facultyId },
        include: {
          employee: true
        }
      });

      if (!faculty || !faculty.employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      const card = await prisma.card.findFirst({
        where: {
          employeeId: faculty.employee.id,
          cardHolderType: 'faculty'
        }
      });

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found for this faculty'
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
          facultyId,
          employeeId: faculty.employee.id,
          facultyName: faculty.employee.displayName || `${faculty.employee.firstName} ${faculty.employee.lastName}`,
          reason: 'manual_reprint'
        }
      ).catch((err) => console.error('[Audit] Failed to log faculty card reprint:', err));

      return res.json({
        success: true,
        message: 'Card moved back to printing queue',
        data: {
          cardId: updatedCard.id,
          isPrinted: updatedCard.isPrinted
        }
      });
    } catch (error: any) {
      console.error('Error reprinting faculty card:', error);
      return res.status(500).json({ success: false, error: 'Failed to reprint card' });
    }
  }
}

