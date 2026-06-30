
import express from 'express';
import { PrismaClient } from '@prisma/client';
import { authenticate, authorize } from '../middlewares/auth';
import { auditLogger } from '../middlewares/auditLogger';
import { UserRole } from '../types';
import multer from 'multer';
import path from 'path';
import fs from 'fs';


const router = express.Router();
const prisma = new PrismaClient();

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads', 'reissue-proofs');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Create new reissue request (with proof file upload)
router.post('/request', authenticate, auditLogger, upload.single('proofFile'), async (req, res) => {
  try {
    const { reason, reasonCode } = req.body;
    const requestedById = (req as any).user.id;

    // Debug logging for file upload
    console.log('--- Reissue Request Debug ---');
    console.log('req.body:', req.body);
    console.log('req.file:', req.file);
    if (req.files) console.log('req.files:', req.files);
    console.log('----------------------------');

    // Get user's employee details
    const userLogin = await prisma.userLogin.findUnique({
      where: { id: requestedById },
      include: {
        employeeDetails: {
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { createdAt: 'desc' },
              take: 1
            }
          }
        }
      }
    });

    if (!userLogin?.employeeDetails) {
      return res.status(404).json({
        success: false,
        message: 'Employee details not found'
      });
    }

    const employeeId = userLogin.employeeDetails.id;
    const currentCard = userLogin.employeeDetails.cards[0];

    // Check if there's already a pending request
    const existingRequest = await prisma.reissueRequest.findFirst({
      where: {
        employeeId,
        status: 'pending'
      }
    });

    if (existingRequest) {
      return res.status(400).json({
        success: false,
        message: 'You already have a pending reissue request'
      });
    }

    // Handle proof file upload
    let proofFileName = null;
    let proofS3Key = null;
    if (req.file) {
      proofFileName = req.file.originalname;
      proofS3Key = path.relative(process.cwd(), req.file.path).replace(/\\/g, '/');
    }

    const reissueRequest = await prisma.reissueRequest.create({
      data: {
        cardHolderType: 'employee',
        employeeId,
        oldCardId: currentCard?.id || null,
        requestedById,
        reason,
        reasonCode,
        status: 'pending',
        proofFileName,
        proofS3Key
      },
      include: {
        employee: {
          include: {
            userLogin: {
              select: {
                email: true,
                phone: true,
                role: true,
                uid: true
              }
            }
          }
        },
        oldCard: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Reissue request submitted successfully',
      data: reissueRequest
    });
  } catch (error) {
    console.error('Error creating reissue request:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get current user's reissue requests
router.get('/my-requests', authenticate, async (req, res) => {
  try {
    const requestedById = (req as any).user.id;

    // Get user's employee details
    const userLogin = await prisma.userLogin.findUnique({
      where: { id: requestedById },
      include: { employeeDetails: true }
    });

    if (!userLogin?.employeeDetails) {
      return res.status(404).json({
        success: false,
        message: 'Employee details not found'
      });
    }

    const requests = await prisma.reissueRequest.findMany({
      where: {
        employeeId: userLogin.employeeDetails.id
      },
      include: {
        oldCard: true,
        approvedBy: {
          select: {
            employeeDetails: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: requests
    });
  } catch (error) {
    console.error('Error fetching user reissue requests:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get all reissue requests (admin/superadmin only)
router.get('/', authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.STAFF), async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const where: any = {};
    
    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { reason: { contains: search as string, mode: 'insensitive' } },
        { employee: {
          OR: [
            { firstName: { contains: search as string, mode: 'insensitive' } },
            { lastName: { contains: search as string, mode: 'insensitive' } },
            { empId: { contains: search as string, mode: 'insensitive' } }
          ]
        }}
      ];
    }

    const [requests, totalCount] = await Promise.all([
      prisma.reissueRequest.findMany({
        where,
        include: {
          employee: {
            include: {
              userLogin: {
                select: {
                  email: true,
                  phone: true,
                  role: true,
                  uid: true
                }
              }
            }
          },
          oldCard: true,
          requestedBy: {
            select: {
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          },
          approvedBy: {
            select: {
              employeeDetails: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          }
        },
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.reissueRequest.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        requests,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: totalCount,
          pages: Math.ceil(totalCount / Number(limit))
        }
      }
    });
  } catch (error) {
    console.error('Error fetching reissue requests:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Approve reissue request (admin/superadmin only)
router.put('/:id/approve', authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN), auditLogger, async (req, res) => {
  try {
    const { id } = req.params;
    const approvedById = (req as any).user.id;

    // Check if request exists and is pending
    const existingRequest = await prisma.reissueRequest.findUnique({
      where: { id },
      include: { employee: true, oldCard: true }
    });

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: 'Reissue request not found'
      });
    }

    if (existingRequest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Request is not pending'
      });
    }

    // Update request status
    const updatedRequest = await prisma.reissueRequest.update({
      where: { id },
      data: {
        status: 'approved',
        approvedById,
        approvedAt: new Date()
      },
      include: {
        employee: {
          include: {
            userLogin: {
              select: {
                email: true,
                phone: true,
                role: true,
                uid: true
              }
            }
          }
        },
        oldCard: true,
        approvedBy: {
          select: {
            employeeDetails: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    // If there's an existing card, mark it as inactive
    if (existingRequest.oldCardId) {
      await prisma.card.update({
        where: { id: existingRequest.oldCardId },
        data: { status: 'inactive' }
      });
    }

    res.json({
      success: true,
      message: 'Reissue request approved successfully',
      data: updatedRequest
    });
  } catch (error) {
    console.error('Error approving reissue request:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Reject reissue request (admin/superadmin only)
router.put('/:id/reject', authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN), auditLogger, async (req, res) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;
    const approvedById = (req as any).user.id;

    // Check if request exists and is pending
    const existingRequest = await prisma.reissueRequest.findUnique({
      where: { id }
    });

    if (!existingRequest) {
      return res.status(404).json({
        success: false,
        message: 'Reissue request not found'
      });
    }

    if (existingRequest.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Request is not pending'
      });
    }

    // Update request status
    const updatedRequest = await prisma.reissueRequest.update({
      where: { id },
      data: {
        status: 'rejected',
        approvedById,
        approvedAt: new Date(),
        rejectionReason
      },
      include: {
        employee: {
          include: {
            userLogin: {
              select: {
                email: true,
                phone: true,
                role: true,
                uid: true
              }
            }
          }
        },
        oldCard: true,
        approvedBy: {
          select: {
            employeeDetails: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    res.json({
      success: true,
      message: 'Reissue request rejected successfully',
      data: updatedRequest
    });
  } catch (error) {
    console.error('Error rejecting reissue request:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get specific reissue request (admin/superadmin only)
router.get('/:id', authenticate, authorize(UserRole.SUPER_ADMIN, UserRole.ADMIN, UserRole.STAFF), async (req, res) => {
  try {
    const { id } = req.params;

    const request = await prisma.reissueRequest.findUnique({
      where: { id },
      include: {
        employee: {
          include: {
            userLogin: {
              select: {
                email: true,
                phone: true,
                role: true,
                uid: true
              }
            }
          }
        },
        oldCard: true,
        requestedBy: {
          select: {
            employeeDetails: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        },
        approvedBy: {
          select: {
            employeeDetails: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Reissue request not found'
      });
    }

    res.json({
      success: true,
      data: request
    });
  } catch (error) {
    console.error('Error fetching reissue request:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

export default router;