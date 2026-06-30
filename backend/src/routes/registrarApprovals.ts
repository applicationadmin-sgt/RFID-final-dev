import express from 'express';

import { PrismaClient } from '@prisma/client';
import { authenticate } from '../middlewares/auth';
import { requirePermission, requireStudentApproval, PermissionCheckRequest } from '../middlewares/permissions';

const router = express.Router();
const prisma = new PrismaClient();

// Approve student data entry for Registrar department
router.post('/approve-data/:studentId',
  authenticate,
  requirePermission('REGISTRAR', 'approve_student_data'),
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
          cardPrintAllowed: false,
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

// Reject student data entry for Registrar department
router.post('/reject-data/:studentId',
  authenticate,
  requirePermission('REGISTRAR', 'approve_student_data'),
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
          dataApprovedById: req.user?.id,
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

// Mark photo as captured for Registrar
router.post('/capture-photo/:studentId',
  authenticate,
  requirePermission('REGISTRAR', 'image_capture'),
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
          cardPrintAllowed: true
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

// Get students ready for photo capture (Registrar)
router.get('/ready-for-photo',
  authenticate,
  requirePermission('REGISTRAR', 'image_capture'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const students = await prisma.studentDetails.findMany({
        where: {
          dataEntryStatus: 'approved',
          photoCaptureAllowed: true,
          photoPath: null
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

// Get students ready for card printing (Registrar)
router.get('/ready-for-printing',
  authenticate,
  requirePermission('REGISTRAR', 'card_printing'),
  async (req: PermissionCheckRequest, res) => {
    try {
      const students = await prisma.studentDetails.findMany({
        where: {
          dataEntryStatus: 'approved',
          cardPrintAllowed: true,
          photoPath: { not: null },
          cards: {
            some: {
              isPrinted: false
            }
          }
        },
        include: {
          cards: {
            where: {
              isPrinted: false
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

// Mark card as printed for Registrar
router.post('/mark-printed/:studentId',
  authenticate,
  requirePermission('REGISTRAR', 'card_printing'),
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

      let card = await prisma.card.findFirst({
        where: {
          studentId: studentId,
          status: 'active'
        }
      });

      if (!card) {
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
        card = await prisma.card.update({
          where: { id: card.id },
          data: {
            isPrinted: true,
            printedBy: req.user?.id,
            printedAt: new Date()
          }
        });
      }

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

