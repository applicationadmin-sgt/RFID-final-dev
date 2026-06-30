import { Request, Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { 
  auditCreate, 
  auditUpdate, 
  auditApprove, 
  auditReject,
  auditCardOperation
} from '../services/auditService'

const prisma = new PrismaClient()

export class CardController {
  // Get user's card details
  static async getMyCard(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id
      const userRole = (req as any).user.role

      console.log('Getting card for user:', { userId, userRole });

      // Find the user's card based on role
      let card
      if (userRole === 'student') {
        const student = await prisma.studentDetails.findFirst({
          where: { userLoginId: userId },
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { issuedAt: 'desc' },
              take: 1
            },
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
        })
        
        console.log('Student found:', student ? 'yes' : 'no')
        
        if (student) {
          if (student.cards.length > 0) {
            // Student has an active card
            card = {
              ...student.cards[0],
              holderInfo: {
                name: `${student.firstName} ${student.lastName || ''}`.trim(),
                registrationNo: student.registrationNo,
                email: student.email,
                phone: student.phone,
                photoPath: student.photoPath || student.photo,
                bloodGroup: student.bloodGroup,
                program: student.section?.program?.programName,
                department: student.section?.program?.department?.departmentName,
                faculty: student.section?.program?.department?.faculty?.facultyName,
                section: student.section?.sectionName,
                batch: student.section?.batchYear,
                validTill: student.cards[0].expiresAt
              }
            }
          } else {
            // Student has no active card, return student details only
            card = {
              id: null,
              cardNumber: null,
              status: 'not_issued',
              issuedAt: null,
              expiresAt: null,
              holderInfo: {
                name: `${student.firstName} ${student.lastName || ''}`.trim(),
                registrationNo: student.registrationNo,
                email: student.email,
                phone: student.phone,
                photoPath: student.photoPath || student.photo,
                bloodGroup: student.bloodGroup,
                program: student.section?.program?.programName,
                department: student.section?.program?.department?.departmentName,
                faculty: student.section?.program?.department?.faculty?.facultyName,
                section: student.section?.sectionName,
                batch: student.section?.batchYear,
                validTill: null
              }
            }
          }
        }
      } else if (userRole === 'faculty' || userRole === 'staff' || userRole === 'admin') {
        // For faculty/staff
        const employee = await prisma.employeeDetails.findFirst({
          where: { userLoginId: userId },
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { issuedAt: 'desc' },
              take: 1
            },
            department: {
              include: {
                faculty: true
              }
            },
            hrTeachingStaffDetails: true,
            hrNonTeachingStaffDetails: true,
            userLogin: {
              select: {
                email: true,
                phone: true
              }
            }
          }
        })
        
        console.log('Employee found:', employee ? 'yes' : 'no')
        
        if (employee) {
          // Get photo path from metadata (same as ready-for-printing endpoint)
          let photoPath = employee.photo;
          if (employee.hrTeachingStaffDetails && employee.hrTeachingStaffDetails.length > 0) {
            const metadata = employee.hrTeachingStaffDetails[0].metadata as any;
            photoPath = metadata?.photoPath || photoPath;
          } else if (employee.hrNonTeachingStaffDetails && employee.hrNonTeachingStaffDetails.length > 0) {
            const metadata = employee.hrNonTeachingStaffDetails[0].metadata as any;
            photoPath = metadata?.photoPath || photoPath;
          }
          
          if (employee.cards.length > 0) {
            // Employee has an active card
            card = {
              ...employee.cards[0],
              holderInfo: {
                name: `${employee.firstName} ${employee.lastName || ''}`.trim(),
                empId: employee.empId,
                designation: employee.designation,
                photoPath: photoPath,
                bloodGroup: employee.bloodGroup,
                department: employee.department?.departmentName,
                faculty: employee.department?.faculty?.facultyName,
                joinDate: employee.joinDate,
                email: employee.userLogin?.email || 'Not available',
                phone: employee.userLogin?.phone || 'Not available',
                validTill: employee.cards[0].expiresAt
              }
            }
          } else {
            // Employee has no active card, return employee details only
            card = {
              id: null,
              cardNumber: null,
              status: 'not_issued',
              issuedAt: null,
              expiresAt: null,
              holderInfo: {
                name: `${employee.firstName} ${employee.lastName || ''}`.trim(),
                empId: employee.empId,
                designation: employee.designation,
                photoPath: photoPath,
                bloodGroup: employee.bloodGroup,
                department: employee.department?.departmentName,
                faculty: employee.department?.faculty?.facultyName,
                joinDate: employee.joinDate,
                email: employee.userLogin?.email || 'Not available',
                phone: employee.userLogin?.phone || 'Not available',
                validTill: null
              }
            }
          }
        }
      } else {
        // For superadmin and other roles - get from UserLogin table directly
        const user = await prisma.userLogin.findUnique({
          where: { id: userId }
        })
        
        console.log('User found in UserLogin:', user ? 'yes' : 'no')
        
        if (user) {
          card = {
            id: null,
            cardNumber: null,
            status: 'not_applicable',
            issuedAt: null,
            expiresAt: null,
            holderInfo: {
              name: user.role === 'superadmin' ? 'Super Admin' : 'Admin User',
              role: userRole,
              email: user.email || 'Not available',
              uid: user.uid,
              validTill: null
            }
          }
        }
      }

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'User details not found'
        })
      }

      return res.json({
        success: true,
        data: { card },
        message: card.status === 'not_issued' 
          ? 'Student details retrieved successfully - No card issued yet'
          : 'Card data retrieved successfully'
      })
    } catch (error) {
      console.error('Error getting card data:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to retrieve card data'
      })
    }
  }

  // Create a reissue request
  static async createReissueRequest(req: Request, res: Response) {
    try {
      console.log('🔄 Creating reissue request with data:', req.body)
      console.log('🔄 Uploaded files:', (req as any).files)
      
      const userId = (req as any).user.id
      const userRole = (req as any).user.role
      const { reasonCode, reason, description, proofFileName } = req.body

      console.log('👤 User info:', { userId, userRole })

      // Validate required fields
      if (!reasonCode || !reason) {
        console.log('❌ Validation failed - missing required fields')
        return res.status(400).json({
          success: false,
          error: 'Reason code and reason are required'
        })
      }

      // Find user's current card and details
      let holderRecord, cardHolderType, cardId
      if (userRole === 'student') {
        const student = await prisma.studentDetails.findFirst({
          where: { userLoginId: userId },
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { issuedAt: 'desc' },
              take: 1
            }
          }
        })
        
        if (!student) {
          console.log('❌ Student record not found for userId:', userId)
          return res.status(404).json({
            success: false,
            error: 'Student record not found'
          })
        }
        
        holderRecord = student
        cardHolderType = 'student'
        cardId = student.cards[0]?.id || null
        console.log('✅ Found student record:', { studentId: student.id, cardId })
      } else {
        const employee = await prisma.employeeDetails.findFirst({
          where: { userLoginId: userId },
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { issuedAt: 'desc' },
              take: 1
            }
          }
        })
        
        if (!employee) {
          console.log('❌ Employee record not found for userId:', userId)
          return res.status(404).json({
            success: false,
            error: 'Employee record not found'
          })
        }
        
        holderRecord = employee
        cardHolderType = 'employee'
        cardId = employee.cards[0]?.id || null
        console.log('✅ Found employee record:', { employeeId: employee.id, cardId })
      }

      // Define comprehensive payment rules based on reason
      const paymentRules: Record<string, { isPaid: boolean; amount: number }> = {
        'broken': { isPaid: true, amount: 100 },
        'lost': { isPaid: true, amount: 100 },
        'faded': { isPaid: false, amount: 0 },
        'info_update': { isPaid: true, amount: 50 },
        'designation_change': { isPaid: false, amount: 0 },
        'validity_expired': { isPaid: true, amount: 100 }
      }

      const paymentInfo = paymentRules[reasonCode]
      if (!paymentInfo) {
        console.log('❌ Invalid reason code:', reasonCode)
        return res.status(400).json({
          success: false,
          error: 'Invalid reason code'
        })
      }

      // Handle file upload for proof (if provided)
      let proofS3Key = null
      let finalProofFileName = null
      const uploadedFile = req.file
      if (uploadedFile) {
        // Store the relative path to the uploaded file
        proofS3Key = `uploads/reissue-proofs/${uploadedFile.filename}`
        finalProofFileName = uploadedFile.originalname
        console.log('📄 Proof file uploaded:', { path: proofS3Key, originalName: finalProofFileName })
      }

      console.log('📝 Request data prepared:', {
        cardHolderType,
        holderRecordId: holderRecord.id,
        reasonCode,
        isPaid: paymentInfo.isPaid,
        paymentAmount: paymentInfo.amount
      })

      // Create the reissue request with comprehensive data
      const requestData: any = {
        cardHolderType,
        reason: description || reason,
        reasonCode,
        isPaid: paymentInfo.isPaid,
        paymentAmount: paymentInfo.isPaid ? paymentInfo.amount : null,
        paymentStatus: paymentInfo.isPaid ? 'pending' : 'not_required',
        requestedById: userId,
        oldCardId: cardId,
        proofS3Key,
        proofFileName: finalProofFileName,
        status: 'pending'
      }

      if (cardHolderType === 'student') {
        requestData.studentId = holderRecord.id
      } else {
        requestData.employeeId = holderRecord.id
      }

      console.log('📝 Request data prepared:', {
        cardHolderType,
        holderRecordId: holderRecord.id,
        reasonCode,
        isPaid: paymentInfo.isPaid,
        paymentAmount: paymentInfo.amount,
        requestedById: userId
      })

      console.log('💾 Creating reissue request with data:', requestData)
      
      const reissueRequest = await prisma.reissueRequest.create({
        data: requestData,
        include: {
          requestedBy: { select: { uid: true, email: true } }
        }
      })
      
      console.log('✅ Reissue request created successfully:', reissueRequest.id)

      // Audit log: Reissue request created
      await auditCreate(req, 'reissue_request', reissueRequest.id, {
        cardHolderType,
        reasonCode,
        status: 'pending',
      })

      return res.json({
        success: true,
        data: {
          request: reissueRequest
        },
        message: 'Reissue request created successfully'
      })
    } catch (error: any) {
      console.error('❌ Error creating reissue request:', error)
      console.error('❌ Error stack:', error.stack)
      return res.status(500).json({
        success: false,
        error: 'Failed to create reissue request',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      })
    }
  }

  // Create a detail update request  
  static async createDetailUpdateRequest(req: Request, res: Response) {
    try {
      console.log('📝 Creating detail update request with data:', req.body)
      
      const userId = (req as any).user.id
      const userRole = (req as any).user.role
      const { updateType, oldData, newData, newPhoto } = req.body
      
      console.log('👤 User info:', { userId, userRole })

      // Find user's current details
      let holderRecord, cardHolderType, cardId
      if (userRole === 'student') {
        const student = await prisma.studentDetails.findFirst({
          where: { userLoginId: userId },
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { issuedAt: 'desc' },
              take: 1
            }
          }
        })
        
        if (!student) {
          return res.status(404).json({
            success: false,
            error: 'Student record not found'
          })
        }
        
        holderRecord = student
        cardHolderType = 'student'
        cardId = student.cards[0]?.id || null
      } else {
        const employee = await prisma.employeeDetails.findFirst({
          where: { userLoginId: userId },
          include: {
            cards: {
              where: { status: 'active' },
              orderBy: { issuedAt: 'desc' },
              take: 1
            }
          }
        })
        
        if (!employee) {
          return res.status(404).json({
            success: false,
            error: 'Employee record not found'
          })
        }
        
        holderRecord = employee
        cardHolderType = 'employee'
        cardId = employee.cards[0]?.id || null
      }

      // Validate new data for duplicates if email or phone is being updated
      if (newData && typeof newData === 'object' && cardHolderType === 'student') {
        const studentRecord = holderRecord as any
        
        if (newData.email && newData.email !== studentRecord.email) {
          console.log('Checking if new email already exists:', newData.email)
          const existingWithEmail = await prisma.studentDetails.findFirst({
            where: { 
              email: newData.email.toLowerCase().trim(),
              id: { not: holderRecord.id }
            }
          })
          
          if (existingWithEmail) {
            return res.status(409).json({
              success: false,
              error: 'Email already exists'
            })
          }
        }

        if (newData.phone && newData.phone !== studentRecord.phone) {
          console.log('Checking if new phone already exists:', newData.phone)
          const existingWithPhone = await prisma.studentDetails.findFirst({
            where: { 
              phone: newData.phone.trim(),
              id: { not: holderRecord.id }
            }
          })
          
          if (existingWithPhone) {
            return res.status(409).json({
              success: false,
              error: 'Phone number already exists'
            })
          }
        }
      }

      // Handle file upload for new photo (if provided)
      let newPhotoS3Key = null
      let newPhotoFileName = null
      const uploadedFile = req.file
      if (uploadedFile) {
        // Store the relative path to the uploaded file
        newPhotoS3Key = `uploads/detail-update-photos/${uploadedFile.filename}`
        newPhotoFileName = uploadedFile.originalname
        console.log('📷 New photo uploaded:', { path: newPhotoS3Key, originalName: newPhotoFileName })
      }

      // Create the detail update request
      const requestData: any = {
        cardHolderType,
        updateType: updateType || 'contact_info',
        oldData: oldData || {},
        newData: newData || {},
        requiresApproval: true,
        requestedById: userId,
        cardId,
        newPhotoS3Key,
        newPhotoFileName: newPhoto?.originalname || null,
        status: 'pending'
      }

      if (cardHolderType === 'student') {
        requestData.studentId = holderRecord.id
      } else {
        requestData.employeeId = holderRecord.id
      }

      console.log('💾 Creating detail update request with data:', requestData)
      
      const updateRequest = await prisma.detailUpdateRequest.create({
        data: requestData,
        include: {
          requestedBy: { select: { uid: true, email: true } }
        }
      })
      
      console.log('✅ Detail update request created successfully:', updateRequest.id)

      // Audit log: Detail update request created
      await auditCreate(req, 'detail_update_request', updateRequest.id, {
        cardHolderType,
        updateType: updateType || 'contact_info',
        status: 'pending',
      })

      return res.json({
        success: true,
        data: {
          request: updateRequest
        },
        message: 'Detail update request created successfully'
      })
    } catch (error: any) {
      console.error('❌ Error creating detail update request:', error)
      console.error('❌ Error stack:', error.stack)
      return res.status(500).json({
        success: false,
        error: 'Failed to create detail update request',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      })
    }
  }

  // Get request history
  static async getRequestHistory(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id
      const userRole = (req as any).user.role
      const page = parseInt(req.query.page as string) || 1
      const limit = parseInt(req.query.limit as string) || 10
      const offset = (page - 1) * limit

      // Find the user's record first
      let holderRecord
      if (userRole === 'student') {
        holderRecord = await prisma.studentDetails.findFirst({
          where: { userLoginId: userId }
        })
      } else {
        holderRecord = await prisma.employeeDetails.findFirst({
          where: { userLoginId: userId }
        })
      }

      if (!holderRecord) {
        return res.status(404).json({ 
          success: false, 
          error: 'User record not found' 
        })
      }

      // Get reissue requests
      const reissueWhere = userRole === 'student' 
        ? { studentId: holderRecord.id }
        : { employeeId: holderRecord.id }
        
      // Detail update requests use the same where condition
      const detailWhere = reissueWhere

      const [reissueRequests, totalReissue] = await Promise.all([
        prisma.reissueRequest.findMany({
          where: reissueWhere,
          include: {
            requestedBy: { select: { uid: true, email: true } },
            approvedBy: { select: { uid: true, email: true } },
            rejectedBy: { select: { uid: true, email: true } }
          },
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: Number(limit)
        }),
        prisma.reissueRequest.count({ where: reissueWhere })
      ])

      // Get detail update requests
      const [detailRequests, totalDetail] = await Promise.all([
        prisma.detailUpdateRequest.findMany({
          where: detailWhere,
          include: {
            requestedBy: { select: { uid: true, email: true } },
            approvedBy: { select: { uid: true, email: true } },
            rejectedBy: { select: { uid: true, email: true } }
          },
          orderBy: { createdAt: 'desc' },
          skip: offset,
          take: Number(limit)
        }),
        prisma.detailUpdateRequest.count({ where: detailWhere })
      ])

      // Combine and sort all requests
      const allRequests = [
        ...reissueRequests.map((req: any) => {
          // Check if reissued card has been printed
          // For approved reissue requests, check if processedAt is set (marked as printed)
          let cardPrinted = false;
          if (req.status === 'approved') {
            // The reissue request has processedAt set when the card is printed
            cardPrinted = !!req.processedAt;
          }
          
          return { 
            ...req, 
            requestType: 'reissue',
            cardPrinted,
            // Include file paths if they exist
            proofS3Key: req.proofS3Key || null,
            proofFileName: req.proofFileName || null
          };
        }),
        ...detailRequests.map((req: any) => ({ 
          ...req, 
          requestType: 'detail_update',
          // Include file paths if they exist
          newPhotoS3Key: req.newPhotoS3Key || null,
          newPhotoFileName: req.newPhotoFileName || null
        }))
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

      const totalRequests = totalReissue + totalDetail
      const totalPages = Math.ceil(totalRequests / limit)

      return res.json({
        success: true,
        data: {
          requests: allRequests.slice(0, limit),
          pagination: {
            total: totalRequests,
            page,
            limit,
            pages: totalPages
          }
        },
        message: 'Request history retrieved successfully'
      })
    } catch (error) {
      console.error('Error getting request history:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to get request history'
      })
    }
  }

  // Get pending requests (for admins)
  static async getPendingRequests(req: Request, res: Response) {
    try {
      const { type, page = 1, limit = 10, status = 'pending', employeeType, departmentType } = req.query
      const pageNum = Number(page)
      const limitNum = Number(limit)
      const offset = (pageNum - 1) * limitNum

      let requests: any[] = []
      let totalRequests = 0

      // Build department filter for employees
      let departmentFilter: any = {}
      if (departmentType && (employeeType === 'faculty' || employeeType === 'staff')) {
        if (departmentType === 'HR_TEACHING') {
          departmentFilter = {
            employee: {
              hrTeachingStaffRoles: {
                some: {}
              }
            }
          }
        } else if (departmentType === 'HR_NON_TEACHING') {
          departmentFilter = {
            employee: {
              hrNonTeachingStaffRoles: {
                some: {}
              }
            }
          }
        }
      }

      // Get reissue requests (if type is 'reissue' or no type specified)
      if (type === 'reissue' || !type) {
        const whereClause: any = { status: status as string }
        
        // Filter by card holder type if employeeType is specified
        if (employeeType === 'faculty' || employeeType === 'staff') {
          whereClause.cardHolderType = 'employee'
          whereClause.employeeId = { not: null }
          
          // Apply department filter if specified
          if (departmentType === 'HR_TEACHING') {
            whereClause.employee = {
              hrTeachingStaffRoles: {
                some: {}
              }
            }
          } else if (departmentType === 'HR_NON_TEACHING') {
            whereClause.employee = {
              hrNonTeachingStaffRoles: {
                some: {}
              }
            }
          }
        } else if (employeeType === 'student') {
          whereClause.cardHolderType = 'student'
        }
        
        // If fetching approved requests for printing, exclude already printed ones
        if (status === 'approved') {
          whereClause.processedAt = null
        }

        const [reissueRequests, totalReissue] = await Promise.all([
          prisma.reissueRequest.findMany({
            where: whereClause,
            include: {
              requestedBy: { select: { uid: true, email: true } },
              student: { 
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
              employee: { 
                include: { 
                  department: {
                    select: {
                      id: true,
                      departmentName: true
                    }
                  },
                  hrTeachingStaffDetails: {
                    select: {
                      metadata: true
                    }
                  },
                  hrNonTeachingStaffDetails: {
                    select: {
                      metadata: true
                    }
                  }
                }
              }
            },
            orderBy: { createdAt: 'desc' },
            skip: offset,
            take: limitNum
          }),
          prisma.reissueRequest.count({ where: whereClause })
        ])
        requests = [...requests, ...reissueRequests.map((req: any) => ({ ...req, requestType: 'reissue' }))]
        totalRequests += totalReissue
      }

      // Get detail update requests
      if (type === 'detail_update' || !type) {
        const detailUpdateWhere: any = { status: status as string }
        
        // Filter by card holder type if employeeType is specified
        if (employeeType === 'faculty' || employeeType === 'staff') {
          detailUpdateWhere.cardHolderType = 'employee'
          detailUpdateWhere.employeeId = { not: null }
          
          // Apply department filter if specified
          if (departmentType === 'HR_TEACHING') {
            detailUpdateWhere.employee = {
              hrTeachingStaffRoles: {
                some: {}
              }
            }
          } else if (departmentType === 'HR_NON_TEACHING') {
            detailUpdateWhere.employee = {
              hrNonTeachingStaffRoles: {
                some: {}
              }
            }
          }
        } else if (employeeType === 'student') {
          detailUpdateWhere.cardHolderType = 'student'
        }

        const [detailUpdateRequests, totalDetailUpdate] = await Promise.all([
          prisma.detailUpdateRequest.findMany({
            where: detailUpdateWhere,
            include: {
              requestedBy: { select: { uid: true, email: true } },
              student: { 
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
              employee: { 
                include: { 
                  department: {
                    select: {
                      id: true,
                      departmentName: true
                    }
                  },
                  hrTeachingStaffDetails: {
                    select: {
                      metadata: true
                    }
                  },
                  hrNonTeachingStaffDetails: {
                    select: {
                      metadata: true
                    }
                  }
                }
              }
            },
            orderBy: { createdAt: 'desc' },
            skip: offset,
            take: limitNum
          }),
          prisma.detailUpdateRequest.count({ where: detailUpdateWhere })
        ])
        requests = [...requests, ...detailUpdateRequests.map((req: any) => ({ ...req, requestType: 'detail_update' }))]
        totalRequests += totalDetailUpdate
      }

      const totalPages = Math.ceil(totalRequests / limitNum)

      return res.json({
        success: true,
        data: {
          requests: requests.slice(0, limitNum),
          pagination: {
            total: totalRequests,
            page: pageNum,
            limit: limitNum,
            pages: totalPages
          }
        },
        message: 'Pending requests retrieved successfully'
      })
    } catch (error) {
      console.error('Error getting pending requests:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to get pending requests'
      })
    }
  }

  // Approve reissue request
  static async approveReissueRequest(req: Request, res: Response) {
    try {
      const { requestId } = req.params
      const userId = (req as any).user.id
      const { comments } = req.body

      // Get current state for audit
      const existingRequest = await prisma.reissueRequest.findUnique({
        where: { id: requestId },
        select: { id: true, status: true, cardHolderType: true }
      })

      const request = await prisma.reissueRequest.update({
        where: { id: requestId },
        data: {
          status: 'approved',
          approvedAt: new Date(),
          approvedById: userId
          // Note: comments field may not exist in schema
        },
        include: {
          requestedBy: { select: { uid: true, email: true } },
          approvedBy: { select: { uid: true, email: true } }
        }
      })

      // Audit log: Reissue request approved
      await auditApprove(
        req,
        'reissue_request',
        requestId,
        { status: existingRequest?.status || 'pending' },
        { status: 'approved' }
      )

      return res.json({
        success: true,
        data: { request },
        message: 'Reissue request approved successfully'
      })
    } catch (error) {
      console.error('Error approving reissue request:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to approve reissue request'
      })
    }
  }

  // Reject reissue request
  static async rejectReissueRequest(req: Request, res: Response) {
    try {
      const { requestId } = req.params
      const userId = (req as any).user.id
      const { reason } = req.body

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          error: 'Rejection reason is required'
        })
      }

      // Get current state for audit
      const existingRequest = await prisma.reissueRequest.findUnique({
        where: { id: requestId },
        select: { id: true, status: true, cardHolderType: true }
      })

      const request = await prisma.reissueRequest.update({
        where: { id: requestId },
        data: {
          status: 'rejected',
          rejectionReason: reason,
          rejectedById: userId,
          rejectedAt: new Date()
        },
        include: {
          requestedBy: { select: { uid: true, email: true } },
          rejectedBy: { select: { uid: true, email: true } }
        }
      })

      console.log('Reissue request rejected:', requestId)

      // Audit log: Reissue request rejected
      await auditReject(
        req,
        'reissue_request',
        requestId,
        { status: existingRequest?.status || 'pending' },
        { status: 'rejected', rejectionReason: reason }
      )

      return res.json({
        success: true,
        data: { request },
        message: 'Reissue request rejected successfully'
      })
    } catch (error) {
      console.error('Error rejecting reissue request:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to reject reissue request'
      })
    }
  }

  // Mark reissue request as printed
  static async markReissuePrinted(req: Request, res: Response) {
    try {
      const { requestId } = req.params

      // Update the reissue request to mark as processed
      const request = await prisma.reissueRequest.update({
        where: { id: requestId },
        data: {
          processedAt: new Date()
        },
        include: {
          employee: { select: { firstName: true, lastName: true, empId: true } },
          student: { select: { firstName: true, lastName: true, registrationNo: true } }
        }
      })

      console.log('Reissue card marked as printed:', requestId)

      return res.json({
        success: true,
        data: { request },
        message: 'Reissue card marked as printed successfully'
      })
    } catch (error) {
      console.error('Error marking reissue card as printed:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to mark reissue card as printed'
      })
    }
  }

  // Approve detail update request
  static async approveDetailUpdateRequest(req: Request, res: Response) {
    try {
      const { requestId } = req.params
      const userId = (req as any).user.id

      console.log('Approving detail update request:', requestId)

      // First, get the full request details
      const updateRequest = await prisma.detailUpdateRequest.findUnique({
        where: { id: requestId },
        include: {
          student: true,
          employee: true
        }
      })

      if (!updateRequest) {
        console.error('Detail update request not found:', requestId)
        return res.status(404).json({
          success: false,
          error: 'Detail update request not found'
        })
      }

      console.log('Update request details:', {
        id: updateRequest.id,
        studentId: updateRequest.studentId,
        employeeId: updateRequest.employeeId,
        status: updateRequest.status,
        newData: updateRequest.newData
      })

      if (updateRequest.status !== 'pending') {
        return res.status(400).json({
          success: false,
          error: `Request has already been ${updateRequest.status}`
        })
      }

      // Apply the updates to the actual student/employee record
      if (updateRequest.studentId && updateRequest.student) {
        // Parse newData if it's a string (stored as JSON in database)
        const newData = typeof updateRequest.newData === 'string' 
          ? JSON.parse(updateRequest.newData) 
          : updateRequest.newData
        
        console.log('Parsed newData:', newData)
        
        // Map frontend field names to database field names
        const mappedData: any = {}
        if (newData.contactNumber) mappedData.phone = newData.contactNumber
        if (newData.email) mappedData.email = newData.email
        if (newData.address) mappedData.address = newData.address
        if (newData.emergencyContact) mappedData.emergencyContact = newData.emergencyContact
        
        console.log('Updating student details:', updateRequest.studentId, mappedData)
        
        await prisma.studentDetails.update({
          where: { id: updateRequest.studentId },
          data: {
            ...mappedData,
            updatedAt: new Date()
          }
        })
        console.log('Applied student detail updates successfully')
      } else if (updateRequest.employeeId && updateRequest.employee) {
        // Parse newData if it's a string (stored as JSON in database)
        const newData = typeof updateRequest.newData === 'string' 
          ? JSON.parse(updateRequest.newData) 
          : updateRequest.newData
        
        console.log('Parsed newData for employee:', newData)
        console.log('Employee object:', {
          id: updateRequest.employee.id,
          userLoginId: updateRequest.employee.userLoginId,
          empId: updateRequest.employee.empId
        })
        
        // For employees, phone and email are in UserLogin table
        const userLoginData: any = {}
        
        // Only update phone if it's provided and valid
        if (newData.contactNumber && newData.contactNumber.trim()) {
          userLoginData.phone = newData.contactNumber
        }
        
        // Only update email if it's provided, valid, and not a placeholder
        if (newData.email && 
            newData.email.trim() && 
            newData.email.toLowerCase() !== 'not available' &&
            newData.email.toLowerCase() !== 'n/a' &&
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newData.email)) {
          userLoginData.email = newData.email.toLowerCase().trim()
        }
        
        // Update UserLogin if there are changes
        if (Object.keys(userLoginData).length > 0) {
          if (!updateRequest.employee.userLoginId) {
            console.error('Employee does not have userLoginId:', updateRequest.employeeId)
            return res.status(400).json({
              success: false,
              error: 'Employee does not have an associated user login'
            })
          }
          
          console.log('Updating UserLogin:', updateRequest.employee.userLoginId, userLoginData)
          
          await prisma.userLogin.update({
            where: { id: updateRequest.employee.userLoginId },
            data: {
              ...userLoginData,
              updatedAt: new Date()
            }
          })
          console.log('Applied employee UserLogin updates successfully')
        } else {
          console.log('No valid updates to apply for employee UserLogin')
        }
        
        // Note: EmployeeDetails table does not have address or emergencyContact fields
        // These fields only exist in StudentDetails
        // If needed in future, they should be added to the database schema first
      }

      // Update the request status
      const request = await prisma.detailUpdateRequest.update({
        where: { id: requestId },
        data: {
          status: 'approved',
          approvedById: userId,
          approvedAt: new Date(),
          processedAt: new Date()
        },
        include: {
          requestedBy: { select: { uid: true, email: true } },
          approvedBy: { select: { uid: true, email: true } }
        }
      })

      console.log('Detail update request approved:', requestId)

      // Audit log: Detail update request approved
      await auditApprove(
        req,
        'detail_update_request',
        requestId,
        { status: updateRequest.status },
        { status: 'approved' },
        { 
          cardHolderType: updateRequest.cardHolderType,
          updateType: updateRequest.updateType 
        }
      )

      return res.json({
        success: true,
        data: { request },
        message: 'Detail update request approved and changes applied successfully'
      })
    } catch (error: any) {
      console.error('Error approving detail update request:', error)
      console.error('Error details:', {
        message: error.message,
        stack: error.stack,
        code: error.code
      })
      return res.status(500).json({
        success: false,
        error: error.message || 'Failed to approve detail update request'
      })
    }
  }

  // Reject detail update request
  static async rejectDetailUpdateRequest(req: Request, res: Response) {
    try {
      const { requestId } = req.params
      const userId = (req as any).user.id
      const { reason } = req.body

      if (!reason || !reason.trim()) {
        return res.status(400).json({
          success: false,
          error: 'Rejection reason is required'
        })
      }

      // Get current state for audit
      const existingRequest = await prisma.detailUpdateRequest.findUnique({
        where: { id: requestId },
        select: { id: true, status: true, cardHolderType: true, updateType: true }
      })

      const request = await prisma.detailUpdateRequest.update({
        where: { id: requestId },
        data: {
          status: 'rejected',
          rejectionReason: reason,
          rejectedById: userId,
          rejectedAt: new Date(),
          processedAt: new Date()
        },
        include: {
          requestedBy: { select: { uid: true, email: true } },
          rejectedBy: { select: { uid: true, email: true } }
        }
      })

      console.log('Detail update request rejected:', requestId)

      // Audit log: Detail update request rejected
      await auditReject(
        req,
        'detail_update_request',
        requestId,
        { status: existingRequest?.status || 'pending' },
        { status: 'rejected', rejectionReason: reason },
        { 
          cardHolderType: existingRequest?.cardHolderType,
          updateType: existingRequest?.updateType 
        }
      )

      return res.json({
        success: true,
        data: { request },
        message: 'Detail update request rejected successfully'
      })
    } catch (error) {
      console.error('Error rejecting detail update request:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to reject detail update request'
      })
    }
  }

  // Get rejected requests
  static async getRejectedRequests(req: Request, res: Response) {
    try {
      const { type, entity, departmentType, page = 1, limit = 10 } = req.query
      const userId = (req as any).user.id
      const pageNum = Number(page)
      const limitNum = Number(limit)
      const offset = (pageNum - 1) * limitNum

      // Build entity filter: 'student', 'employee', or undefined (both)
      const entityFilter = entity === 'student' 
        ? { studentId: { not: null } }
        : entity === 'employee'
        ? { employeeId: { not: null } }
        : {}

      // Build department filter for employees
      let departmentFilter: any = {}
      if (departmentType && entity === 'employee') {
        if (departmentType === 'HR_TEACHING') {
          departmentFilter = {
            employee: {
              hrTeachingStaffRoles: {
                some: {}
              }
            }
          }
        } else if (departmentType === 'HR_NON_TEACHING') {
          departmentFilter = {
            employee: {
              hrNonTeachingStaffRoles: {
                some: {}
              }
            }
          }
        }
      }

      let requests: any[] = []
      let totalRequests = 0

      // Get rejected reissue requests (if type is 'reissue')
      if (type === 'reissue') {
        const reissueWhere: any = { 
          status: 'rejected',
          rejectedById: userId,
          ...entityFilter,
          ...departmentFilter
        }

        const [reissueRequests, totalReissue] = await Promise.all([
          prisma.reissueRequest.findMany({
            where: reissueWhere,
            include: {
              requestedBy: { select: { uid: true, email: true } },
              student: { select: { firstName: true, lastName: true, registrationNo: true } },
              employee: { select: { firstName: true, lastName: true, empId: true } },
              rejectedBy: { 
                select: { 
                  uid: true, 
                  email: true,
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
            orderBy: { rejectedAt: 'desc' },
            skip: offset,
            take: limitNum
          }),
          prisma.reissueRequest.count({ 
            where: reissueWhere
          })
        ])
        requests = reissueRequests.map((req: any) => ({ ...req, requestType: 'reissue' }))
        totalRequests = totalReissue
      }
      // Get rejected detail update requests (if type is 'detail_update')
      else if (type === 'detail_update') {
        const detailUpdateWhere: any = { 
          status: 'rejected',
          rejectedById: userId,
          ...entityFilter,
          ...departmentFilter
        }

        const [detailUpdateRequests, totalDetailUpdate] = await Promise.all([
          prisma.detailUpdateRequest.findMany({
            where: detailUpdateWhere,
            include: {
              requestedBy: { select: { uid: true, email: true } },
              student: { select: { firstName: true, lastName: true, registrationNo: true } },
              employee: { select: { firstName: true, lastName: true, empId: true } },
              rejectedBy: { 
                select: { 
                  uid: true, 
                  email: true,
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
            orderBy: { rejectedAt: 'desc' },
            skip: offset,
            take: limitNum
          }),
          prisma.detailUpdateRequest.count({ 
            where: detailUpdateWhere
          })
        ])
        requests = detailUpdateRequests.map((req: any) => ({ ...req, requestType: 'detail_update' }))
        totalRequests = totalDetailUpdate
      }
      // Get both types if no type is specified (not recommended with department filtering)
      else {
        const reissueWhere: any = { 
          status: 'rejected',
          rejectedById: userId,
          ...entityFilter,
          ...departmentFilter
        }
        const detailUpdateWhere: any = { 
          status: 'rejected',
          rejectedById: userId,
          ...entityFilter,
          ...departmentFilter
        }

        const [reissueRequests, totalReissue, detailUpdateRequests, totalDetailUpdate] = await Promise.all([
          prisma.reissueRequest.findMany({
            where: reissueWhere,
            include: {
              requestedBy: { select: { uid: true, email: true } },
              student: { select: { firstName: true, lastName: true, registrationNo: true } },
              employee: { select: { firstName: true, lastName: true, empId: true } },
              rejectedBy: { 
                select: { 
                  uid: true, 
                  email: true,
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
            orderBy: { rejectedAt: 'desc' },
            skip: 0,
            take: limitNum * 2
          }),
          prisma.reissueRequest.count({ where: reissueWhere }),
          prisma.detailUpdateRequest.findMany({
            where: detailUpdateWhere,
            include: {
              requestedBy: { select: { uid: true, email: true } },
              student: { select: { firstName: true, lastName: true, registrationNo: true } },
              employee: { select: { firstName: true, lastName: true, empId: true } },
              rejectedBy: { 
                select: { 
                  uid: true, 
                  email: true,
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
            orderBy: { rejectedAt: 'desc' },
            skip: 0,
            take: limitNum * 2
          }),
          prisma.detailUpdateRequest.count({ where: detailUpdateWhere })
        ])
        
        const allRequests = [
          ...reissueRequests.map((req: any) => ({ ...req, requestType: 'reissue' })),
          ...detailUpdateRequests.map((req: any) => ({ ...req, requestType: 'detail_update' }))
        ].sort((a, b) => new Date(b.rejectedAt).getTime() - new Date(a.rejectedAt).getTime())
        
        requests = allRequests.slice(offset, offset + limitNum)
        totalRequests = totalReissue + totalDetailUpdate
      }

      const totalPages = Math.ceil(totalRequests / limitNum)

      return res.json({
        success: true,
        data: {
          requests,
          pagination: {
            total: totalRequests,
            page: pageNum,
            limit: limitNum,
            pages: totalPages
          }
        },
        message: 'Rejected requests retrieved successfully'
      })
    } catch (error) {
      console.error('Error getting rejected requests:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to get rejected requests'
      })
    }
  }
}