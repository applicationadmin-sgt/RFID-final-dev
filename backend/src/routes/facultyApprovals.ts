import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth';
import { requirePermission, requireFacultyApproval, loadDepartmentPermissions, PermissionCheckRequest } from '../middlewares/permissions';
import { auditApprove, auditUpload, auditCardOperation } from '../services/auditService';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const prisma = new PrismaClient();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads', 'faculty-photos');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const facultyId = req.params.id || req.params.facultyId;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `faculty-${facultyId}-${timestamp}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Approve faculty data entry for HR Teaching Staff department
router.post('/hr-teaching/approve-data/:employeeId',
  authenticate,
  requirePermission('HR_TEACHING', 'approve_staff_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { employeeId } = req.params;
      const { comments } = req.body;

      const employee = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId: employeeId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      const metadata = employee.metadata as any;
      if (metadata?.dataEntryStatus === 'approved') {
        return res.status(400).json({
          success: false,
          error: 'Faculty data is already approved'
        });
      }

      const updatedEmployee = await prisma.hrTeachingStaffDetails.update({
        where: { id: employee.id },
        data: {
          metadata: {
            ...(metadata || {}),
            dataEntryStatus: 'approved',
            dataApprovedById: req.user?.id,
            dataApprovedAt: new Date().toISOString(),
            photoCaptureAllowed: true,
            cardPrintAllowed: false,
            approvalComments: comments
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

      // Automatically activate the user login account when faculty data is approved
      if (updatedEmployee.employee?.userLogin) {
        await prisma.userLogin.update({
          where: { id: updatedEmployee.employee.userLogin.id },
          data: {
            status: 'active'
          }
        });
      }

      // Audit log for faculty approval
      await auditApprove(req, 'faculty', employeeId,
        { dataEntryStatus: metadata?.dataEntryStatus || 'pending' },
        { dataEntryStatus: 'approved', approvedBy: req.user?.id }
      ).catch(err => console.error('[Audit] Failed to log faculty approval:', err));

      res.json({
        success: true,
        data: updatedEmployee,
        message: 'Faculty data approved successfully. User account activated. Photo capture is now enabled.'
      });
    } catch (error) {
      console.error('Error approving faculty data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve faculty data'
      });
    }
  }
);

// Reject faculty data entry for HR Teaching Staff department
router.post('/hr-teaching/reject-data/:employeeId',
  authenticate,
  requirePermission('HR_TEACHING', 'approve_staff_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { employeeId } = req.params;
      const { comments } = req.body;

      if (!comments) {
        return res.status(400).json({
          success: false,
          error: 'Rejection comments are required'
        });
      }

      const employee = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId: employeeId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      const metadata = employee.metadata as any;
      const updatedEmployee = await prisma.hrTeachingStaffDetails.update({
        where: { id: employee.id },
        data: {
          metadata: {
            ...(metadata || {}),
            dataEntryStatus: 'rejected',
            dataApprovedById: req.user?.id,
            dataApprovedAt: new Date().toISOString(),
            photoCaptureAllowed: false,
            cardPrintAllowed: false,
            approvalComments: comments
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
        data: updatedEmployee,
        message: 'Faculty data rejected. Data entry team can make corrections and resubmit.'
      });
    } catch (error) {
      console.error('Error rejecting faculty data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject faculty data'
      });
    }
  }
);

// Get faculty ready for photo capture (HR Teaching)
router.get('/hr-teaching/ready-for-photo',
  authenticate,
  requirePermission('HR_TEACHING', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { captured } = req.query;
      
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

      // Filter based on captured parameter
      const filteredFaculty = faculty.filter((f: any) => {
        const metadata = f.metadata as any;
        const hasPhoto = !!metadata?.photoPath;
        
        if (captured === 'true') {
          // Return only faculty with captured photos
          return metadata?.photoCaptureAllowed && hasPhoto;
        } else {
          // Return only faculty without photos (default behavior)
          return metadata?.photoCaptureAllowed && !hasPhoto;
        }
      });

      res.json({
        success: true,
        data: filteredFaculty
      });
    } catch (error) {
      console.error('Error fetching faculty ready for photo:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty ready for photo capture'
      });
    }
  }
);

// Get faculty ready for card printing (HR Teaching)
router.get('/hr-teaching/ready-for-printing',
  authenticate,
  requirePermission('HR_TEACHING', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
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
              department: true,
              cards: {
                where: {
                  isPrinted: false
                }
              }
            }
          }
        }
      });

      // Filter those ready for printing and transform to flat structure
      const readyForPrinting = faculty
        .filter((f: any) => {
          const metadata = f.metadata as any;
          return metadata?.cardPrintAllowed && metadata?.photoPath && f.employee.cards.length > 0;
        })
        .map((f: any) => {
          const metadata = f.metadata as any;
          return {
            id: f.id,
            employeeId: f.employeeId, // Foreign key for marking as printed
            empId: f.employee?.empId || f.employeeId, // Actual employee ID from employee_details
            firstName: metadata?.firstName || f.employee?.firstName || f.employee?.userLogin?.firstName || '',
            middleName: metadata?.middleName || f.employee?.middleName || '',
            lastName: metadata?.lastName || f.employee?.lastName || f.employee?.userLogin?.lastName || '',
            email: metadata?.email || f.employee?.userLogin?.email || '',
            phone: metadata?.phone || f.employee?.phone || f.employee?.userLogin?.phone || '',
            designation: metadata?.designation || f.employee?.designation || '',
            photoPath: metadata?.photoPath || '',
            bloodGroup: f.employee?.bloodGroup || '',
            address: f.employee?.address || '',
            department: f.employee?.department ? {
              id: f.employee.department.id,
              name: f.employee.department.departmentName
            } : null,
            cards: f.employee?.cards || []
          };
        });

      res.json({
        success: true,
        data: readyForPrinting
      });
    } catch (error) {
      console.error('Error fetching faculty ready for printing:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty ready for card printing'
      });
    }
  }
);

// Upload photo for faculty (HR Teaching)
router.post('/hr-teaching/upload-photo/:id',
  authenticate,
  requirePermission('HR_TEACHING', 'image_capture'),
  upload.single('photo'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { id } = req.params;

      if (!req.file) {
        return res.status(400).json({
          success: false,
          error: 'No photo file provided'
        });
      }

      const facultyMember = await prisma.hrTeachingStaffDetails.findUnique({
        where: { id }
      });

      if (!facultyMember) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(404).json({
          success: false,
          error: 'Faculty member not found'
        });
      }

      const metadata = facultyMember.metadata as any;
      if (!metadata?.photoCaptureAllowed) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed. Faculty data must be approved first.'
        });
      }

      // Delete old photo if exists
      if (metadata?.photoPath) {
        const oldPhotoPath = path.join(process.cwd(), metadata.photoPath);
        if (fs.existsSync(oldPhotoPath)) {
          fs.unlinkSync(oldPhotoPath);
        }
      }

      const photoPath = `/uploads/faculty-photos/${req.file.filename}`;

      const updatedFaculty = await prisma.hrTeachingStaffDetails.update({
        where: { id },
        data: {
          metadata: {
            ...(metadata || {}),
            photoPath,
            photoCapturedAt: new Date().toISOString(),
            photoCapturedBy: req.user?.uid,
            cardPrintAllowed: true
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

      // Create a card record for this faculty member when photo is uploaded
      console.log(`🎫 Creating/ensuring card record for faculty ${updatedFaculty.employeeId}`);
      try {
        const existingCard = await prisma.card.findFirst({
          where: { employeeId: updatedFaculty.employee.id },
          orderBy: { createdAt: 'desc' }
        });

        if (!existingCard) {
          // Create a new card with isPrinted=false
          const newCard = await prisma.card.create({
            data: {
              cardHolderType: 'faculty',
              employeeId: updatedFaculty.employee.id,
              isPrinted: false,
              status: 'active'
            }
          });
          console.log(`✅ Created new card for faculty: ${newCard.id.substring(0, 8)}... (isPrinted=false)`);
        } else {
          console.log(`✅ Card already exists for faculty: ${existingCard.id.substring(0, 8)}... (isPrinted=${existingCard.isPrinted})`);
        }
      } catch (cardError) {
        console.error(`❌ Error creating card record:`, cardError);
      }

      // Audit log for photo upload
      await auditUpload(req, 'faculty', updatedFaculty.employeeId, {
        filename: req.file?.filename,
        photoPath
      }).catch(err => console.error('[Audit] Failed to log faculty photo upload:', err));

      res.json({
        success: true,
        data: updatedFaculty,
        message: 'Photo uploaded successfully. Card printing is now enabled.'
      });
    } catch (error) {
      console.error('Error uploading photo:', error);
      // Clean up uploaded file on error
      if (req.file) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({
        success: false,
        error: 'Failed to upload photo'
      });
    }
  }
);

// Mark photo as captured for faculty (HR Teaching)
router.post('/hr-teaching/capture-photo/:employeeId',
  authenticate,
  requirePermission('HR_TEACHING', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { employeeId } = req.params;
      const { photoPath, capturedBy } = req.body;

      if (!photoPath) {
        return res.status(400).json({
          success: false,
          error: 'Photo path is required'
        });
      }

      const employee = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId: employeeId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      const metadata = employee.metadata as any;
      if (!metadata?.photoCaptureAllowed) {
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed. Faculty data must be approved first.'
        });
      }

      const updatedEmployee = await prisma.hrTeachingStaffDetails.update({
        where: { id: employee.id },
        data: {
          metadata: {
            ...(metadata || {}),
            photoPath,
            photoCapturedAt: new Date().toISOString(),
            photoCapturedBy: capturedBy || req.user?.uid,
            cardPrintAllowed: true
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
        data: updatedEmployee,
        message: 'Photo captured successfully. Card printing is now enabled.'
      });
    } catch (error) {
      console.error('Error capturing photo:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to capture photo'
      });
    }
  }
);

// Mark card as printed for faculty (HR Teaching)
router.post('/hr-teaching/mark-printed/:empId',
  authenticate,
  requirePermission('HR_TEACHING', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { empId } = req.params;

      // Find employee by empId (the actual employee ID like "7744889900")
      const employee = await prisma.employeeDetails.findUnique({
        where: { empId: empId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Faculty not found'
        });
      }

      // Find all unprinted cards for this employee and mark them as printed
      const unprintedCards = await prisma.card.findMany({
        where: {
          employeeId: employee.id,
          isPrinted: false
        }
      });

      if (unprintedCards.length === 0) {
        // Create a new card record if none exists
        const card = await prisma.card.create({
          data: {
            cardHolderType: 'faculty',
            employeeId: employee.id,
            status: 'active',
            isPrinted: true
          }
        });

        await auditCardOperation(req, 'print', card.id,
          { isPrinted: false },
          { isPrinted: true },
          {
            cardId: card.id,
            employeeId: employee.id,
            facultyName: employee.displayName || `${employee.firstName} ${employee.lastName}`
          }
        ).catch(err => console.error('[Audit] Failed to log card printing:', err));

        return res.json({
          success: true,
          data: {
            cardId: card.id,
            employeeId: employee.id,
            isPrinted: true
          },
          message: 'Card marked as printed successfully'
        });
      }

      // Mark all unprinted cards as printed
      await prisma.card.updateMany({
        where: {
          employeeId: employee.id,
          isPrinted: false
        },
        data: {
          isPrinted: true
        }
      });

      // Get the updated card for response
      const card = unprintedCards[0];

      // Get the updated card for response

      // Audit log for card printing
      await auditCardOperation(req, 'print', card.id,
        { isPrinted: false },
        { isPrinted: true },
        {
          cardId: card.id,
          employeeId: employee.id,
          facultyName: employee.displayName || `${employee.firstName} ${employee.lastName}`
        }
      ).catch(err => console.error('[Audit] Failed to log card printing:', err));

      res.json({
        success: true,
        data: {
          cardId: card.id,
          employeeId: employee.id,
          isPrinted: true
        },
        message: 'Card marked as printed successfully'
      });
    } catch (error) {
      console.error('Error marking card as printed:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to mark card as printed'
      });
    }
  }
);

// Get rejected faculty entries by current user (HR Teaching)
router.get('/hr-teaching/rejected-by-me',
  authenticate,
  requirePermission('HR_TEACHING', 'approve_staff_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const userId = req.user?.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const rejectedFaculty = await prisma.hrTeachingStaffDetails.findMany({
        where: {
          metadata: {
            path: ['dataEntryStatus'],
            equals: 'rejected'
          },
          AND: {
            metadata: {
              path: ['dataApprovedById'],
              equals: userId
            }
          }
        },
        include: {
          employee: {
            include: {
              userLogin: true,
              department: true
            }
          }
        },
        orderBy: {
          updatedAt: 'desc'
        },
        skip,
        take: limit
      });

      const totalCount = await prisma.hrTeachingStaffDetails.count({
        where: {
          metadata: {
            path: ['dataEntryStatus'],
            equals: 'rejected'
          },
          AND: {
            metadata: {
              path: ['dataApprovedById'],
              equals: userId
            }
          }
        }
      });

      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: {
          faculty: rejectedFaculty,
          pagination: {
            currentPage: page,
            totalPages,
            totalCount,
            hasNext: page < totalPages,
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      console.error('Error fetching rejected faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch rejected faculty entries'
      });
    }
  }
);

// Edit/Update faculty data (HR Teaching)
router.put('/hr-teaching/edit-data/:employeeId',
  authenticate,
  loadDepartmentPermissions,
  async (req: PermissionCheckRequest, res: Response) => {
    try {
      // Check if user has permission for HR Teaching department
      const hasDeptAccess = req.departmentPermissions?.some(
        (dp: any) => dp.department.departmentName === 'HR_TEACHING' && 
        (dp.permissions.some((p: any) => p.permission.permissionName === 'staff_data_entry' || p.permission.permissionName === 'staff_data_entry_edit'))
      );

      if (!hasDeptAccess) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You don\'t have permission to edit HR Teaching faculty.'
        });
      }

      const { employeeId } = req.params;
      const { 
        firstName, 
        middleName, 
        lastName, 
        email, 
        phone, 
        designation,
        qualification,
        departmentId 
      } = req.body;

      // Get existing HR Teaching staff details
      const existingDetails = await prisma.hrTeachingStaffDetails.findFirst({
        where: { employeeId },
        include: { employee: true }
      });

      if (!existingDetails) {
        return res.status(404).json({
          success: false,
          error: 'Faculty member not found'
        });
      }

      // Update both EmployeeDetails and HrTeachingStaffDetails in a transaction
      const result = await prisma.$transaction(async (tx) => {
        // Update employee basic details
        const updatedEmployee = await tx.employeeDetails.update({
          where: { id: employeeId },
          data: {
            firstName: firstName?.trim(),
            lastName: lastName?.trim(),
            designation,
            departmentId
          }
        });

        // Update user login if email or phone changed
        if (existingDetails.employee.userLoginId) {
          await tx.userLogin.update({
            where: { id: existingDetails.employee.userLoginId },
            data: {
              email: email?.trim(),
              phone: phone?.trim()
            }
          });
        }

        // Update HR Teaching staff details metadata
        const currentMetadata = existingDetails.metadata as any || {};
        const updatedMetadata = {
          ...currentMetadata,
          firstName: firstName?.trim(),
          middleName: middleName?.trim() || null,
          lastName: lastName?.trim() || null,
          email: email?.trim(),
          phone: phone?.trim(),
          designation,
          qualification,
          lastModifiedBy: req.user?.id,
          lastModifiedAt: new Date().toISOString()
        };

        const updatedDetails = await tx.hrTeachingStaffDetails.update({
          where: { id: existingDetails.id },
          data: {
            qualification,
            metadata: updatedMetadata
          }
        });

        return { employee: updatedEmployee, details: updatedDetails };
      });

      res.json({
        success: true,
        message: 'Faculty data updated successfully',
        data: result
      });
    } catch (error) {
      console.error('Error updating faculty data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update faculty data'
      });
    }
  }
);

// Search faculty by employee ID (HR Teaching)
router.get('/hr-teaching/search',
  authenticate,
  loadDepartmentPermissions,
  async (req: PermissionCheckRequest, res: Response) => {
    try {
      const { empId } = req.query;

      if (!empId) {
        return res.status(400).json({
          success: false,
          error: 'Employee ID is required'
        });
      }

      // Check if user has permission for HR Teaching department
      const user = req.user;
      const hasDeptAccess = req.departmentPermissions?.some(
        (dp: any) => dp.department.departmentName === 'HR_TEACHING' && 
        (dp.permissions.some((p: any) => p.permission.permissionName === 'staff_data_entry' || p.permission.permissionName === 'staff_data_entry_edit'))
      );

      if (!hasDeptAccess) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You don\'t have permission to search HR Teaching faculty.'
        });
      }

      const facultyDetails = await prisma.hrTeachingStaffDetails.findFirst({
        where: {
          employee: {
            empId: empId as string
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

      if (!facultyDetails) {
        return res.status(404).json({
          success: false,
          error: 'Faculty member not found. Please check the employee ID and try again.'
        });
      }

      res.json({
        success: true,
        data: facultyDetails
      });
    } catch (error) {
      console.error('Error searching faculty:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search faculty'
      });
    }
  }
);

// Get single faculty member by ID (HR Teaching) - MUST be last to avoid route conflicts
router.get('/hr-teaching/:id',
  authenticate,
  requirePermission('HR_TEACHING', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { id } = req.params;

      const facultyMember = await prisma.hrTeachingStaffDetails.findUnique({
        where: { id },
        include: {
          employee: {
            include: {
              userLogin: true,
              department: true
            }
          }
        }
      });

      if (!facultyMember) {
        return res.status(404).json({
          success: false,
          error: 'Faculty member not found'
        });
      }

      res.json({
        success: true,
        data: facultyMember
      });
    } catch (error) {
      console.error('Error fetching faculty member:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty member'
      });
    }
  }
);

export default router;
