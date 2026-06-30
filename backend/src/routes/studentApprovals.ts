import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth';
import { requirePermission, requireAnyDepartmentPermission, requireStudentApproval, loadDepartmentPermissions, PermissionCheckRequest } from '../middlewares/permissions';
import { auditCardOperation } from '../services/auditService';
import { UserRole } from '../types';

const router = express.Router();
const prisma = new PrismaClient();

// Approve student data entry (requires approve_student_data permission)
router.post('/approve-data/:studentId',
  authenticate,
  requirePermission('ADMISSION', 'approve_student_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { studentId } = req.params;
      const { comments } = req.body;

      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      if (student.dataEntryStatus === 'approved') {
        return res.status(400).json({
          success: false,
          error: 'Student data is already approved'
        });
      }

      const updatedStudent = await prisma.studentDetails.update({
        where: { id: studentId },
        data: {
          dataEntryStatus: 'approved',
          dataApprovedById: req.user?.id,
          dataApprovedAt: new Date(),
          photoCaptureAllowed: true,
          cardPrintAllowed: false, // Card printing requires photo to be captured first
          approvalComments: comments
        },
        include: {
          userLogin: true,
          section: {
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
            }
          },
          dataApprovedBy: {
            select: {
              uid: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true
                }
              }
            }
          }
        }
      });

      // Automatically activate the user login account when student data is approved
      if (updatedStudent.userLogin) {
        await prisma.userLogin.update({
          where: { id: updatedStudent.userLogin.id },
          data: {
            status: 'active'
          }
        });
      }

      res.json({
        success: true,
        data: updatedStudent,
        message: 'Student data approved successfully. User account activated. Photo capture is now enabled.'
      });
    } catch (error) {
      console.error('Error approving student data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve student data'
      });
    }
  }
);

// Reject student data entry (requires approve_student_data permission)
router.post('/reject-data/:studentId',
  authenticate,
  requirePermission('ADMISSION', 'approve_student_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { studentId } = req.params;
      const { comments } = req.body;

      if (!comments) {
        return res.status(400).json({
          success: false,
          error: 'Rejection comments are required'
        });
      }

      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      const updatedStudent = await prisma.studentDetails.update({
        where: { id: studentId },
        data: {
          dataEntryStatus: 'rejected',
          dataApprovedById: req.user?.uid,
          dataApprovedAt: new Date(),
          photoCaptureAllowed: false,
          cardPrintAllowed: false,
          approvalComments: comments
        },
        include: {
          section: {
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
            }
          },
          dataApprovedBy: {
            select: {
              uid: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true
                }
              }
            }
          }
        }
      });

      res.json({
        success: true,
        data: updatedStudent,
        message: 'Student data rejected. Data entry team can make corrections and resubmit.'
      });
    } catch (error) {
      console.error('Error rejecting student data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject student data'
      });
    }
  }
);

// Mark photo as captured (requires image_capture permission and approved student data)
router.post('/capture-photo/:studentId',
  authenticate,
  requirePermission('ADMISSION', 'image_capture'),
  requireStudentApproval('photo_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { studentId } = req.params;
      const { photoPath, capturedBy } = req.body;

      if (!photoPath) {
        return res.status(400).json({
          success: false,
          error: 'Photo path is required'
        });
      }

      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      if (!student.photoCaptureAllowed) {
        return res.status(403).json({
          success: false,
          error: 'Photo capture is not allowed. Student data must be approved first.'
        });
      }

      const updatedStudent = await prisma.studentDetails.update({
        where: { id: studentId },
        data: {
          photoPath,
          photoCapturedAt: new Date(),
          photoCapturedBy: capturedBy || req.user?.uid,
          cardPrintAllowed: true // Enable card printing after photo capture
        },
        include: {
          section: {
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
            }
          }
        }
      });

      res.json({
        success: true,
        data: updatedStudent,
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

// Enable card printing for student (requires card_printing permission and photo captured)
router.post('/enable-card-printing/:studentId',
  authenticate,
  requirePermission('ADMISSION', 'card_printing'),
  requireStudentApproval('card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { studentId } = req.params;

      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      if (!student.cardPrintAllowed) {
        return res.status(403).json({
          success: false,
          error: 'Card printing is not allowed. Photo must be captured first.'
        });
      }

      if (!student.photoPath) {
        return res.status(403).json({
          success: false,
          error: 'Cannot enable card printing without a captured photo'
        });
      }

      res.json({
        success: true,
        data: student,
        message: 'Card printing is already enabled for this student'
      });
    } catch (error) {
      console.error('Error enabling card printing:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to enable card printing'
      });
    }
  }
);

// Get students ready for photo capture
router.get('/ready-for-photo',
  authenticate,
  requirePermission('ADMISSION', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const students = await prisma.studentDetails.findMany({
        where: {
          dataEntryStatus: 'approved',
          photoCaptureAllowed: true,
          photoPath: null // No photo captured yet
        },
        include: {
          section: {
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
            }
          },
          dataApprovedBy: {
            select: {
              uid: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true
                }
              }
            }
          }
        },
        orderBy: { dataApprovedAt: 'asc' }
      });

      res.json({
        success: true,
        data: students
      });
    } catch (error) {
      console.error('Error fetching students ready for photo:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch students ready for photo capture'
      });
    }
  }
);

// Get students ready for card printing
router.get('/ready-for-printing',
  authenticate,
  requirePermission('ADMISSION', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const students = await prisma.studentDetails.findMany({
        where: {
          dataEntryStatus: 'approved',
          cardPrintAllowed: true,
          photoPath: { not: null },
          cards: {
            some: {
              isPrinted: false // Must have at least one unprinted card
            }
          }
        },
        include: {
          cards: {
            where: {
              isPrinted: false
            },
            select: {
              id: true,
              isPrinted: true,
              status: true,
              createdAt: true,
              updatedAt: true
            }
          },
          section: true,
          program: {
            include: {
              department: {
                include: {
                  faculty: true
                }
              }
            }
          },
          dataApprovedBy: {
            select: {
              uid: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true
                }
              }
            }
          }
        },
        orderBy: { photoCapturedAt: 'asc' }
      });

      res.json({
        success: true,
        data: students
      });
    } catch (error) {
      console.error('Error fetching students ready for printing:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch students ready for card printing'
      });
    }
  }
);

// Bulk approve multiple students
router.post('/bulk-approve',
  authenticate,
  requirePermission('ADMISSION', 'approve_student_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { studentIds, comments } = req.body;

      if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Student IDs array is required'
        });
      }

      const updatedStudents = await prisma.studentDetails.updateMany({
        where: {
          id: { in: studentIds },
          dataEntryStatus: 'pending'
        },
        data: {
          dataEntryStatus: 'approved',
          dataApprovedById: req.user?.uid,
          dataApprovedAt: new Date(),
          photoCaptureAllowed: true,
          cardPrintAllowed: false,
          approvalComments: comments
        }
      });

      res.json({
        success: true,
        data: { updatedCount: updatedStudents.count },
        message: `${updatedStudents.count} students approved successfully`
      });
    } catch (error) {
      console.error('Error bulk approving students:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to bulk approve students'
      });
    }
  }
);

// Get rejected student entries by current user
router.get('/rejected-by-me',
  authenticate,
  requireAnyDepartmentPermission(['ADMISSION', 'REGISTRAR'], 'approve_student_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const userId = req.user?.id;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const skip = (page - 1) * limit;

      const rejectedStudents = await prisma.studentDetails.findMany({
        where: {
          dataEntryStatus: 'rejected',
          dataApprovedById: userId
        },
        include: {
          section: {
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
            }
          },
          program: {
            include: {
              department: {
                include: {
                  faculty: true
                }
              }
            }
          },
          dataApprovedBy: {
            select: {
              uid: true,
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true,
                  displayName: true
                }
              }
            }
          }
        },
        orderBy: {
          dataApprovedAt: 'desc'
        },
        skip,
        take: limit
      });

      const totalCount = await prisma.studentDetails.count({
        where: {
          dataEntryStatus: 'rejected',
          dataApprovedById: userId
        }
      });

      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: {
          students: rejectedStudents,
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
      console.error('Error fetching rejected students:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch rejected student entries'
      });
    }
  }
);

// Get approval statistics
router.get('/stats',
  authenticate,
  requireAnyDepartmentPermission(['ADMISSION', 'REGISTRAR'], 'approve_student_data'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const [
        pendingCount,
        approvedCount,
        rejectedCount,
        readyForPhotoCount,
        readyForPrintingCount,
        completedCount
      ] = await Promise.all([
        prisma.studentDetails.count({ where: { dataEntryStatus: 'pending' } }),
        prisma.studentDetails.count({ where: { dataEntryStatus: 'approved' } }),
        prisma.studentDetails.count({ where: { dataEntryStatus: 'rejected' } }),
        prisma.studentDetails.count({ 
          where: { 
            dataEntryStatus: 'approved',
            OR: [
              { photoPath: null },
              { photoPath: '' }
            ]
          } 
        }),
        prisma.studentDetails.count({ 
          where: { 
            photoPath: { not: null },
            cards: {
              none: {
                isPrinted: true
              }
            }
          } 
        }),
        prisma.studentDetails.count({ 
          where: { 
            cards: {
              some: {
                isPrinted: true
              }
            }
          } 
        })
      ]);

      res.json({
        success: true,
        data: {
          pending: pendingCount,
          approved: approvedCount,
          rejected: rejectedCount,
          readyForPhoto: readyForPhotoCount,
          readyForPrinting: readyForPrintingCount,
          completed: completedCount
        }
      });
    } catch (error) {
      console.error('Error fetching approval stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch approval statistics'
      });
    }
  }
);

// Mark card as printed (requires card_printing permission)
router.post('/mark-printed/:studentId',
  authenticate,
  requirePermission('ADMISSION', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const { studentId } = req.params;

      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      // Find or create a card record for this student and mark it as printed
      let card = await prisma.card.findFirst({
        where: {
          studentId: studentId,
          status: 'active'
        }
      });

      if (!card) {
        // Create a new card record
        card = await prisma.card.create({
          data: {
            cardHolderType: 'student',
            studentId: studentId,
            status: 'active',
            isPrinted: true,
            printedBy: req.user?.id,
            printedAt: new Date()
          }
        });
      } else {
        // Update existing card to mark as printed
        card = await prisma.card.update({
          where: { id: card.id },
          data: {
            isPrinted: true,
            printedBy: req.user?.id,
            printedAt: new Date()
          }
        });
      }

      // Audit log for card printing
      await auditCardOperation(req, 'print', card.id,
        { isPrinted: false },
        { isPrinted: true, printedBy: req.user?.id, printedAt: card.printedAt },
        {
          cardId: card.id,
          studentId: studentId,
          studentName: student.displayName || `${student.firstName} ${student.lastName}`
        }
      ).catch(err => console.error('[Audit] Failed to log card printing:', err));

      res.json({
        success: true,
        data: {
          cardId: card.id,
          studentId: studentId,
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

export default router;