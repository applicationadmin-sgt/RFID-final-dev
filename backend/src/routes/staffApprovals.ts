import express, { Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth';
import { requirePermission, loadDepartmentPermissions, PermissionCheckRequest } from '../middlewares/permissions';
import { auditCardOperation } from '../services/auditService';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = express.Router();
const prisma = new PrismaClient();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads', 'staff-photos');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const staffId = req.params.id || req.params.employeeId;
    const timestamp = Date.now();
    const ext = path.extname(file.originalname);
    cb(null, `staff-${staffId}-${timestamp}${ext}`);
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

// Approve staff data entry for HR Non-Teaching Staff department
router.post('/hr-non-teaching/approve-data/:employeeId',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'approve_staff_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { employeeId } = req.params;
      const { comments } = req.body;

      const employee = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId: employeeId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      const metadata = employee.metadata as any;
      if (metadata?.dataEntryStatus === 'approved') {
        return res.status(400).json({
          success: false,
          error: 'Staff data is already approved'
        });
      }

      const updatedEmployee = await prisma.hrNonTeachingStaffDetails.update({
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

      // Automatically activate the user login account when staff data is approved
      if (updatedEmployee.employee?.userLogin) {
        await prisma.userLogin.update({
          where: { id: updatedEmployee.employee.userLogin.id },
          data: {
            status: 'active'
          }
        });
      }

      res.json({
        success: true,
        data: updatedEmployee,
        message: 'Staff data approved successfully. User account activated. Photo capture is now enabled.'
      });
    } catch (error) {
      console.error('Error approving staff data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve staff data'
      });
    }
  }
);

// Reject staff data entry for HR Non-Teaching Staff department
router.post('/hr-non-teaching/reject-data/:employeeId',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'approve_staff_data'),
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

      const employee = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId: employeeId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      const metadata = employee.metadata as any;
      const updatedEmployee = await prisma.hrNonTeachingStaffDetails.update({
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
        message: 'Staff data rejected. Data entry team can make corrections and resubmit.'
      });
    } catch (error) {
      console.error('Error rejecting staff data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject staff data'
      });
    }
  }
);

// Get staff ready for photo capture (HR Non-Teaching)
router.get('/hr-non-teaching/ready-for-photo',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { captured } = req.query;
      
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

      // Filter based on captured parameter
      const filteredStaff = staff.filter((s: any) => {
        const metadata = s.metadata as any;
        const hasPhoto = !!metadata?.photoPath;
        
        if (captured === 'true') {
          // Return only staff with captured photos
          return metadata?.photoCaptureAllowed && hasPhoto;
        } else {
          // Return only staff without photos (default behavior)
          return metadata?.photoCaptureAllowed && !hasPhoto;
        }
      });

      res.json({
        success: true,
        data: filteredStaff
      });
    } catch (error) {
      console.error('Error fetching staff ready for photo:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch staff ready for photo capture'
      });
    }
  }
);

// Get staff ready for card printing (HR Non-Teaching)
router.get('/hr-non-teaching/ready-for-printing',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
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
      const readyForPrinting = staff
        .filter((s: any) => {
          const metadata = s.metadata as any;
          return metadata?.cardPrintAllowed && metadata?.photoPath && s.employee.cards.length > 0;
        })
        .map((s: any) => {
          const metadata = s.metadata as any;
          return {
            id: s.id,
            employeeId: s.employeeId, // Foreign key for marking as printed
            empId: s.employee?.empId || s.employeeId, // Actual employee ID from employee_details
            firstName: metadata?.firstName || s.employee?.firstName || s.employee?.userLogin?.firstName || '',
            middleName: metadata?.middleName || s.employee?.middleName || '',
            lastName: metadata?.lastName || s.employee?.lastName || s.employee?.userLogin?.lastName || '',
            email: metadata?.email || s.employee?.userLogin?.email || '',
            phone: metadata?.phone || s.employee?.phone || s.employee?.userLogin?.phone || '',
            designation: metadata?.designation || s.employee?.designation || '',
            photoPath: metadata?.photoPath || '',
            bloodGroup: s.employee?.bloodGroup || '',
            address: s.employee?.address || '',
            department: s.employee?.department ? {
              id: s.employee.department.id,
              name: s.employee.department.departmentName
            } : null,
            cards: s.employee?.cards || []
          };
        });

      res.json({
        success: true,
        data: readyForPrinting
      });
    } catch (error) {
      console.error('Error fetching staff ready for printing:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch staff ready for card printing'
      });
    }
  }
);

// Upload photo for staff (HR Non-Teaching)
router.post('/hr-non-teaching/upload-photo/:id',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'image_capture'),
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

      const staffMember = await prisma.hrNonTeachingStaffDetails.findUnique({
        where: { id }
      });

      if (!staffMember) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(404).json({
          success: false,
          error: 'Staff member not found'
        });
      }

      const metadata = staffMember.metadata as any;
      if (!metadata?.photoCaptureAllowed) {
        // Clean up uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed. Staff data must be approved first.'
        });
      }

      // Delete old photo if exists
      if (metadata?.photoPath) {
        const oldPhotoPath = path.join(process.cwd(), metadata.photoPath);
        if (fs.existsSync(oldPhotoPath)) {
          fs.unlinkSync(oldPhotoPath);
        }
      }

      const photoPath = `/uploads/staff-photos/${req.file.filename}`;

      const updatedStaff = await prisma.hrNonTeachingStaffDetails.update({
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

      // Create a card record for this staff member when photo is uploaded
      console.log(`🎫 Creating/ensuring card record for staff ${updatedStaff.employeeId}`);
      try {
        const existingCard = await prisma.card.findFirst({
          where: { employeeId: updatedStaff.employee.id },
          orderBy: { createdAt: 'desc' }
        });

        if (!existingCard) {
          // Create a new card with isPrinted=false
          const newCard = await prisma.card.create({
            data: {
              cardHolderType: 'staff',
              employeeId: updatedStaff.employee.id,
              isPrinted: false,
              status: 'active'
            }
          });
          console.log(`✅ Created new card for staff: ${newCard.id.substring(0, 8)}... (isPrinted=false)`);
        } else {
          console.log(`✅ Card already exists for staff: ${existingCard.id.substring(0, 8)}... (isPrinted=${existingCard.isPrinted})`);
        }
      } catch (cardError) {
        console.error(`❌ Error creating card record:`, cardError);
      }

      res.json({
        success: true,
        data: updatedStaff,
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

// Mark photo as captured for staff (HR Non-Teaching)
router.post('/hr-non-teaching/capture-photo/:employeeId',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'image_capture'),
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

      const employee = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId: employeeId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
        });
      }

      const metadata = employee.metadata as any;
      if (!metadata?.photoCaptureAllowed) {
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed. Staff data must be approved first.'
        });
      }

      const updatedEmployee = await prisma.hrNonTeachingStaffDetails.update({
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

// Mark card as printed for staff (HR Non-Teaching)
router.post('/hr-non-teaching/mark-printed/:empId',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { empId } = req.params;

      // Find employee by empId (the actual employee ID)
      const employee = await prisma.employeeDetails.findUnique({
        where: { empId: empId }
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Staff not found'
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
            cardHolderType: 'staff',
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
            staffName: employee.displayName || `${employee.firstName} ${employee.lastName}`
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

      // Audit log for card printing
      await auditCardOperation(req, 'print', card.id,
        { isPrinted: false },
        { isPrinted: true },
        {
          cardId: card.id,
          employeeId: employee.id,
          staffName: employee.displayName || `${employee.firstName} ${employee.lastName}`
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

// Get rejected staff entries by current user (HR Non-Teaching)
router.get('/hr-non-teaching/rejected-by-me',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'approve_staff_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const userId = req.user?.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const rejectedStaff = await prisma.hrNonTeachingStaffDetails.findMany({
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

      const totalCount = await prisma.hrNonTeachingStaffDetails.count({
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
          staff: rejectedStaff,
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
      console.error('Error fetching rejected staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch rejected staff entries'
      });
    }
  }
);

// Edit/Update staff data (HR Non-Teaching)
router.put('/hr-non-teaching/edit-data/:employeeId',
  authenticate,
  loadDepartmentPermissions,
  async (req: PermissionCheckRequest, res: Response) => {
    try {
      // Check if user has permission for HR Non-Teaching department
      const hasDeptAccess = req.departmentPermissions?.some(
        (dp: any) => dp.department.departmentName === 'HR_NON_TEACHING' && 
        (dp.permissions.some((p: any) => p.permission.permissionName === 'staff_data_entry' || p.permission.permissionName === 'staff_data_entry_edit'))
      );

      if (!hasDeptAccess) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You don\'t have permission to edit HR Non-Teaching staff.'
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
        skillSet,
        departmentId 
      } = req.body;

      // Get existing HR Non-Teaching staff details
      const existingDetails = await prisma.hrNonTeachingStaffDetails.findFirst({
        where: { employeeId },
        include: { employee: true }
      });

      if (!existingDetails) {
        return res.status(404).json({
          success: false,
          error: 'Staff member not found'
        });
      }

      // Update both EmployeeDetails and HrNonTeachingStaffDetails in a transaction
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

        // Update HR Non-Teaching staff details metadata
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
          skillSet,
          lastModifiedBy: req.user?.id,
          lastModifiedAt: new Date().toISOString()
        };

        const updatedDetails = await tx.hrNonTeachingStaffDetails.update({
          where: { id: existingDetails.id },
          data: {
            qualification,
            skillSet,
            metadata: updatedMetadata
          }
        });

        return { employee: updatedEmployee, details: updatedDetails };
      });

      res.json({
        success: true,
        message: 'Staff data updated successfully',
        data: result
      });
    } catch (error) {
      console.error('Error updating staff data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update staff data'
      });
    }
  }
);

// Search staff by employee ID (HR Non-Teaching)
router.get('/hr-non-teaching/search',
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

      // Check if user has permission for HR Non-Teaching department
      const user = req.user;
      const hasDeptAccess = req.departmentPermissions?.some(
        (dp: any) => dp.department.departmentName === 'HR_NON_TEACHING' && 
        (dp.permissions.some((p: any) => p.permission.permissionName === 'staff_data_entry' || p.permission.permissionName === 'staff_data_entry_edit'))
      );

      if (!hasDeptAccess) {
        return res.status(403).json({
          success: false,
          error: 'Access denied. You don\'t have permission to search HR Non-Teaching staff.'
        });
      }

      const staffDetails = await prisma.hrNonTeachingStaffDetails.findFirst({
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

      if (!staffDetails) {
        return res.status(404).json({
          success: false,
          error: 'Staff member not found. Please check the employee ID and try again.'
        });
      }

      res.json({
        success: true,
        data: staffDetails
      });
    } catch (error) {
      console.error('Error searching staff:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search staff'
      });
    }
  }
);

// Get single staff member by ID (HR Non-Teaching) - MUST be last to avoid route conflicts
router.get('/hr-non-teaching/:id',
  authenticate,
  requirePermission('HR_NON_TEACHING', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { id } = req.params;

      const staffMember = await prisma.hrNonTeachingStaffDetails.findUnique({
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

      if (!staffMember) {
        return res.status(404).json({
          success: false,
          error: 'Staff member not found'
        });
      }

      res.json({
        success: true,
        data: staffMember
      });
    } catch (error) {
      console.error('Error fetching staff member:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch staff member'
      });
    }
  }
);

export default router;
