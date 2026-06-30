import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: string;
    departmentPermissions?: any;
  };
}

export class AnalyticsController {
  
  /**
   * Global analytics across all departments
   */
  async getGlobalAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const { department, status, startDate, endDate, search, page = '1', limit = '10' } = req.query;

      // Parse pagination parameters
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);

      // Build date filter
      const dateFilter = startDate && endDate ? {
        createdAt: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      } : {};

      // Students Analytics (Admission + Registrar)
      const studentFilters: any = { ...dateFilter };
      
      if (status && status !== 'All Status') {
        studentFilters.dataEntryStatus = status as string;
      }
      
      if (search) {
        studentFilters.OR = [
          { firstName: { contains: search as string, mode: 'insensitive' } },
          { lastName: { contains: search as string, mode: 'insensitive' } },
          { registrationNo: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      const studentsTotal = await prisma.studentDetails.count({
        where: studentFilters
      });

      const studentsPending = await prisma.studentDetails.count({
        where: { ...dateFilter, dataEntryStatus: 'pending' }
      });

      const studentsReissue = await prisma.reissueRequest.count({
        where: {
          ...dateFilter,
          studentId: { not: null }
        }
      });

      // Faculty Analytics (HR Teaching)
      const facultyTotal = await prisma.hrTeachingStaffDetails.count({
        where: dateFilter
      });

      const facultyPending = await prisma.hrTeachingStaffDetails.count({
        where: { 
          ...dateFilter,
          metadata: {
            path: ['dataEntryStatus'],
            equals: 'pending'
          }
        }
      });

      const facultyReissue = await prisma.reissueRequest.count({
        where: {
          ...dateFilter,
          employee: {
            hrTeachingStaffDetails: { 
              some: {}
            }
          }
        }
      });

      // Staff Analytics (HR Non-Teaching)
      const staffTotal = await prisma.hrNonTeachingStaffDetails.count({
        where: dateFilter
      });

      const staffPending = await prisma.hrNonTeachingStaffDetails.count({
        where: { 
          ...dateFilter,
          metadata: {
            path: ['dataEntryStatus'],
            equals: 'pending'
          }
        }
      });

      const staffReissue = await prisma.reissueRequest.count({
        where: {
          ...dateFilter,
          employee: {
            hrNonTeachingStaffDetails: { 
              some: {}
            }
          }
        }
      });

      // Calculate totals
      const totalActiveCards = studentsTotal + facultyTotal + staffTotal;
      const totalPending = studentsPending + facultyPending + staffPending;
      const totalReissue = studentsReissue + facultyReissue + staffReissue;

      // Department breakdown
      const departmentBreakdown = [
        { 
          name: 'Admi..', 
          activeCards: studentsTotal, 
          pending: studentsPending, 
          reissue: studentsReissue 
        },
        { 
          name: 'Regis.', 
          activeCards: studentsTotal, 
          pending: studentsPending, 
          reissue: studentsReissue 
        },
        { 
          name: 'Faculty..', 
          activeCards: facultyTotal, 
          pending: facultyPending, 
          reissue: facultyReissue 
        },
        { 
          name: 'Staff', 
          activeCards: staffTotal, 
          pending: staffPending, 
          reissue: staffReissue 
        }
      ];

      // Faculty breakdown
      const facultyBreakdown = await this.getFacultyBreakdown(dateFilter);

      // Monthly trends (last 12 months)
      const monthlyTrends = await this.getMonthlyTrends();

      // Get all card holders with pagination
      const allCardHolders = await this.getAllCardHolders(pageNum, limitNum, search as string);

      res.json({
        success: true,
        data: {
          summary: {
            activeCards: totalActiveCards,
            pendingRequests: totalPending,
            reissueRequests: totalReissue
          },
          departmentBreakdown,
          facultyBreakdown,
          monthlyTrends,
          allCardHolders
        }
      });

    } catch (error) {
      console.error('Global analytics error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch global analytics' 
      });
    }
  }

  /**
   * Department-specific analytics
   */
  async getDepartmentAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const { dept } = req.params;
      const { status, startDate, endDate, search } = req.query;
      
      // Build date filter
      const dateFilter = startDate && endDate ? {
        createdAt: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      } : {};

      let activeCards, pendingRequests, reissueRequests;

      switch (dept.toUpperCase()) {
        case 'ADMISSION':
        case 'REGISTRAR':
          // Build student-specific filters
          const studentFilters: any = { ...dateFilter };
          
          if (status && status !== 'All Status') {
            studentFilters.dataEntryStatus = status as string;
          }
          
          if (search) {
            studentFilters.OR = [
              { firstName: { contains: search as string, mode: 'insensitive' } },
              { lastName: { contains: search as string, mode: 'insensitive' } },
              { registrationNo: { contains: search as string, mode: 'insensitive' } }
            ];
          }

          activeCards = await prisma.studentDetails.count({
            where: studentFilters
          });
          pendingRequests = await prisma.studentDetails.count({
            where: { ...dateFilter, dataEntryStatus: 'pending' }
          });
          reissueRequests = await prisma.reissueRequest.count({
            where: {
              ...dateFilter,
              studentId: { not: null }
            }
          });
          break;

        case 'HR_TEACHING':
          activeCards = await prisma.hrTeachingStaffDetails.count({
            where: dateFilter
          });
          pendingRequests = await prisma.hrTeachingStaffDetails.count({
            where: { 
              ...dateFilter,
              metadata: {
                path: ['dataEntryStatus'],
                equals: 'pending'
              }
            }
          });
          reissueRequests = await prisma.reissueRequest.count({
            where: {
              ...dateFilter,
              employee: {
                hrTeachingStaffDetails: { 
                  some: {}
                }
              }
            }
          });
          break;

        case 'HR_NON_TEACHING':
          activeCards = await prisma.hrNonTeachingStaffDetails.count({
            where: dateFilter
          });
          pendingRequests = await prisma.hrNonTeachingStaffDetails.count({
            where: { 
              ...dateFilter,
              metadata: {
                path: ['dataEntryStatus'],
                equals: 'pending'
              }
            }
          });
          reissueRequests = await prisma.reissueRequest.count({
            where: {
              ...dateFilter,
              employee: {
                hrNonTeachingStaffDetails: { 
                  some: {}
                }
              }
            }
          });
          break;

        default:
          return res.status(400).json({ 
            success: false, 
            error: 'Invalid department' 
          });
      }

      // Monthly trends for this department
      const monthlyTrends = await this.getDepartmentMonthlyTrends(dept);

      // Department card holders
      const departmentCardHolders = await this.getDepartmentCardHolders(dept, search as string);

      res.json({
        success: true,
        data: {
          summary: {
            activeCards: activeCards,
            pendingRequests,
            reissueRequests
          },
          monthlyTrends,
          departmentCardHolders
        }
      });

    } catch (error) {
      console.error('Department analytics error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch department analytics' 
      });
    }
  }

  /**
   * Dashboard analytics endpoint (backward compatibility)
   */
  async getDashboardAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const { department, status, startDate, endDate, search } = req.query;
      
      if (department && department !== 'All Departments') {
        // Route to department analytics
        req.params = { dept: department as string };
        return this.getDepartmentAnalytics(req, res);
      } else {
        // Route to global analytics
        return this.getGlobalAnalytics(req, res);
      }
    } catch (error) {
      console.error('Dashboard analytics error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch dashboard analytics' 
      });
    }
  }

  /**
   * Monthly trends for global analytics
   */
  private async getMonthlyTrends() {
    const trends = [];
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      const monthlyCards = await prisma.card.count({
        where: {
          createdAt: {
            gte: monthStart,
            lte: monthEnd
          }
        }
      });

      const monthlyReissue = await prisma.reissueRequest.count({
        where: {
          createdAt: {
            gte: monthStart,
            lte: monthEnd
          }
        }
      });

      trends.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        cards: monthlyCards,
        reissue: monthlyReissue
      });
    }

    return trends;
  }

  /**
   * Monthly trends for department analytics
   */
  private async getDepartmentMonthlyTrends(dept: string) {
    const trends = [];
    
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

      let monthlyCards = 0;
      let monthlyReissue = 0;

      switch (dept.toUpperCase()) {
        case 'ADMISSION':
        case 'REGISTRAR':
          monthlyCards = await prisma.card.count({
            where: {
              createdAt: {
                gte: monthStart,
                lte: monthEnd
              },
              studentId: { not: null }
            }
          });
          monthlyReissue = await prisma.reissueRequest.count({
            where: {
              createdAt: {
                gte: monthStart,
                lte: monthEnd
              },
              studentId: { not: null }
            }
          });
          break;
          
        case 'HR_TEACHING':
          monthlyCards = await prisma.card.count({
            where: {
              createdAt: {
                gte: monthStart,
                lte: monthEnd
              },
              employee: {
                hrTeachingStaffDetails: {
                  some: {}
                }
              }
            }
          });
          monthlyReissue = await prisma.reissueRequest.count({
            where: {
              createdAt: {
                gte: monthStart,
                lte: monthEnd
              },
              employee: {
                hrTeachingStaffDetails: {
                  some: {}
                }
              }
            }
          });
          break;
          
        case 'HR_NON_TEACHING':
          monthlyCards = await prisma.card.count({
            where: {
              createdAt: {
                gte: monthStart,
                lte: monthEnd
              },
              employee: {
                hrNonTeachingStaffDetails: {
                  some: {}
                }
              }
            }
          });
          monthlyReissue = await prisma.reissueRequest.count({
            where: {
              createdAt: {
                gte: monthStart,
                lte: monthEnd
              },
              employee: {
                hrNonTeachingStaffDetails: {
                  some: {}
                }
              }
            }
          });
          break;
      }

      trends.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
        cards: monthlyCards,
        reissue: monthlyReissue
      });
    }

    return trends;
  }

  /**
   * Recent activity for the table
   */
  private async getRecentActivity() {
    try {
      const recentCards = await prisma.card.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          student: {
            select: {
              firstName: true,
              lastName: true,
              registrationNo: true
            }
          },
          employee: {
            select: {
              firstName: true,
              lastName: true,
              empId: true
            }
          }
        }
      });

      return recentCards.map(card => ({
        id: card.id,
        cardId: card.student?.registrationNo || card.employee?.empId || `CARD-${card.id.slice(-6)}`,
        name: card.student 
          ? `${card.student.firstName} ${card.student.lastName || ''}`
          : `${card.employee?.firstName || ''} ${card.employee?.lastName || ''}`,
        type: card.student ? 'Student' : 'Employee',
        status: card.isPrinted ? 'Printed' : 'Pending',
        date: card.createdAt.toISOString()
      }));
    } catch (error) {
      console.error('Error fetching recent activity:', error);
      return [];
    }
  }

  /**
   * Department-specific card holders
   */
  private async getDepartmentCardHolders(dept: string, search?: string) {
    try {
      let cards: any[] = [];

      switch (dept.toUpperCase()) {
        case 'ADMISSION':
        case 'REGISTRAR':
          // Build search filter for students
          const studentSearchFilter = search ? {
            student: {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' as any } },
                { lastName: { contains: search, mode: 'insensitive' as any } },
                { registrationNo: { contains: search, mode: 'insensitive' as any } }
              ]
            }
          } : {};

          // Get all student cards
          const studentCards = await prisma.card.findMany({
            where: {
              studentId: { not: null },
              ...studentSearchFilter
            },
            orderBy: { createdAt: 'desc' },
            include: {
              student: {
                select: {
                  firstName: true,
                  lastName: true,
                  registrationNo: true,
                  currentSemester: true,
                  program: {
                    select: {
                      programName: true
                    }
                  }
                }
              }
            }
          });

          cards = studentCards.map(card => ({
            id: card.id,
            cardId: card.student?.registrationNo || `CARD-${card.id.slice(-6)}`,
            name: `${card.student?.firstName || ''} ${card.student?.lastName || ''}`,
            type: 'Student',
            details: `${card.student?.program?.programName || 'N/A'} - Sem ${card.student?.currentSemester || 'N/A'}`,
            status: card.isPrinted ? 'Printed' : 'Pending',
            date: card.createdAt.toISOString()
          }));
          break;

        case 'HR_TEACHING':
          // Build search filter for teaching staff
          const teachingSearchFilter = search ? {
            employee: {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' as any } },
                { lastName: { contains: search, mode: 'insensitive' as any } },
                { empId: { contains: search, mode: 'insensitive' as any } }
              ]
            }
          } : {};

          // Get all teaching staff cards
          const teachingCards = await prisma.card.findMany({
            where: {
              employee: {
                hrTeachingStaffDetails: {
                  some: {}
                }
              },
              ...teachingSearchFilter
            },
            orderBy: { createdAt: 'desc' },
            include: {
              employee: {
                select: {
                  firstName: true,
                  lastName: true,
                  empId: true,
                  designation: true,
                  department: {
                    select: {
                      departmentName: true
                    }
                  }
                }
              }
            }
          });

          cards = teachingCards.map(card => ({
            id: card.id,
            cardId: card.employee?.empId || `CARD-${card.id.slice(-6)}`,
            name: `${card.employee?.firstName || ''} ${card.employee?.lastName || ''}`,
            type: 'Teaching Staff',
            details: `${card.employee?.designation || 'N/A'} - ${card.employee?.department?.departmentName || 'N/A'}`,
            status: card.isPrinted ? 'Printed' : 'Pending',
            date: card.createdAt.toISOString()
          }));
          break;

        case 'HR_NON_TEACHING':
          // Build search filter for non-teaching staff
          const nonTeachingSearchFilter = search ? {
            employee: {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' as any } },
                { lastName: { contains: search, mode: 'insensitive' as any } },
                { empId: { contains: search, mode: 'insensitive' as any } }
              ]
            }
          } : {};

          // Get all non-teaching staff cards
          const nonTeachingCards = await prisma.card.findMany({
            where: {
              employee: {
                hrNonTeachingStaffDetails: {
                  some: {}
                }
              },
              ...nonTeachingSearchFilter
            },
            orderBy: { createdAt: 'desc' },
            include: {
              employee: {
                select: {
                  firstName: true,
                  lastName: true,
                  empId: true,
                  designation: true,
                  department: {
                    select: {
                      departmentName: true
                    }
                  }
                }
              }
            }
          });

          cards = nonTeachingCards.map(card => ({
            id: card.id,
            cardId: card.employee?.empId || `CARD-${card.id.slice(-6)}`,
            name: `${card.employee?.firstName || ''} ${card.employee?.lastName || ''}`,
            type: 'Non-Teaching Staff',
            details: `${card.employee?.designation || 'N/A'} - ${card.employee?.department?.departmentName || 'N/A'}`,
            status: card.isPrinted ? 'Printed' : 'Pending',
            date: card.createdAt.toISOString()
          }));
          break;

        default:
          cards = [];
      }

      return cards;
    } catch (error) {
      console.error('Error fetching department card holders:', error);
      return [];
    }
  }

  /**
   * Faculty breakdown - Get analytics grouped by faculty
   */
  private async getFacultyBreakdown(dateFilter: any) {
    try {
      // Get all faculties
      const faculties = await prisma.facultySchoolList.findMany({
        where: { isActive: true },
        select: {
          id: true,
          facultyName: true,
          facultyCode: true,
          departments: {
            select: {
              id: true,
              departmentName: true,
              programs: {
                select: {
                  id: true,
                  sections: {
                    select: {
                      id: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      const facultyBreakdown = await Promise.all(
        faculties.map(async (faculty) => {
          // Get all section IDs under this faculty
          const sectionIds = faculty.departments.flatMap(dept =>
            dept.programs.flatMap(prog =>
              prog.sections.map(sec => sec.id)
            )
          );

          // Count students in these sections
          const activeCards = await prisma.studentDetails.count({
            where: {
              sectionId: { in: sectionIds },
              ...dateFilter
            }
          });

          const pending = await prisma.studentDetails.count({
            where: {
              sectionId: { in: sectionIds },
              dataEntryStatus: 'pending',
              ...dateFilter
            }
          });

          const reissue = await prisma.reissueRequest.count({
            where: {
              student: {
                sectionId: { in: sectionIds }
              },
              ...dateFilter
            }
          });

          return {
            name: faculty.facultyName,
            code: faculty.facultyCode,
            activeCards,
            pending,
            reissue,
            departmentCount: faculty.departments.length
          };
        })
      );

      return facultyBreakdown.sort((a, b) => b.activeCards - a.activeCards);
    } catch (error) {
      console.error('Error fetching faculty breakdown:', error);
      return [];
    }
  }

  /**
   * Get all card holders across all departments with pagination
   */
  private async getAllCardHolders(page: number = 1, limit: number = 10, search?: string) {
    try {
      const skip = (page - 1) * limit;

      // Build search filter
      const searchFilter = search ? {
        OR: [
          {
            student: {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' as any } },
                { lastName: { contains: search, mode: 'insensitive' as any } },
                { registrationNo: { contains: search, mode: 'insensitive' as any } }
              ]
            }
          },
          {
            employee: {
              OR: [
                { firstName: { contains: search, mode: 'insensitive' as any } },
                { lastName: { contains: search, mode: 'insensitive' as any } },
                { empId: { contains: search, mode: 'insensitive' as any } }
              ]
            }
          }
        ]
      } : {};

      // Get all cards from all departments
      const [allCards, totalCount] = await Promise.all([
        prisma.card.findMany({
          where: searchFilter,
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            student: {
              select: {
                firstName: true,
                lastName: true,
                registrationNo: true,
                currentSemester: true,
                program: {
                  select: {
                    programName: true
                  }
                }
              }
            },
            employee: {
              select: {
                firstName: true,
                lastName: true,
                empId: true,
                designation: true,
                department: {
                  select: {
                    departmentName: true
                  }
                },
                hrTeachingStaffDetails: {
                  select: {
                    id: true
                  }
                }
              }
            }
          }
        }),
        prisma.card.count({
          where: searchFilter
        })
      ]);

      const formattedCards = allCards.map(card => {
        if (card.student) {
          return {
            id: card.id,
            cardId: card.student.registrationNo || `CARD-${card.id.slice(-6)}`,
            name: `${card.student.firstName} ${card.student.lastName || ''}`,
            type: 'Student',
            details: `${card.student.program?.programName || 'N/A'} - Sem ${card.student.currentSemester || 'N/A'}`,
            status: card.isPrinted ? 'Printed' : 'Pending',
            date: card.createdAt.toISOString()
          };
        } else if (card.employee) {
          const isTeaching = card.employee.hrTeachingStaffDetails && card.employee.hrTeachingStaffDetails.length > 0;
          return {
            id: card.id,
            cardId: card.employee.empId || `CARD-${card.id.slice(-6)}`,
            name: `${card.employee.firstName} ${card.employee.lastName || ''}`,
            type: isTeaching ? 'Teaching Staff' : 'Non-Teaching Staff',
            details: `${card.employee.designation || 'N/A'} - ${card.employee.department?.departmentName || 'N/A'}`,
            status: card.isPrinted ? 'Printed' : 'Pending',
            date: card.createdAt.toISOString()
          };
        }
        return null;
      }).filter(Boolean);

      return {
        data: formattedCards,
        total: totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit)
      };
    } catch (error) {
      console.error('Error fetching all card holders:', error);
      return {
        data: [],
        total: 0,
        page: 1,
        totalPages: 1
      };
    }
  }

  /**
   * Card analytics endpoint
   */
  async getCardAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      // Implementation for card-specific analytics
      res.json({
        success: true,
        data: {
          message: 'Card analytics endpoint - to be implemented'
        }
      });
    } catch (error) {
      console.error('Card analytics error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch card analytics' 
      });
    }
  }

  /**
   * General analytics info
   */
  async getAnalyticsInfo(req: AuthenticatedRequest, res: Response) {
    try {
      res.json({
        success: true,
        data: {
          message: 'Analytics system operational',
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Analytics info error:', error);
      res.status(500).json({ 
        success: false, 
        error: 'Failed to fetch analytics info' 
      });
    }
  }

  /**
   * Student Leaderboard - For Admission/Registrar departments
   */
  async getStudentLeaderboard(req: AuthenticatedRequest, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      // Build date filter
      const dateFilter = startDate && endDate ? {
        createdAt: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      } : {};

      // 1. Data Entry Leaderboard - Count of students created by each staff
      const dataEntryLeaderboard = await prisma.studentDetails.groupBy({
        by: ['createdBy'],
        where: {
          createdBy: { not: null },
          createdAt: dateFilter.createdAt || undefined
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20
      });

      // Get user details for data entry
      const entryUserIds = dataEntryLeaderboard
        .map(item => item.createdBy)
        .filter((id): id is string => id !== null);

      const entryUsers = await prisma.userLogin.findMany({
        where: { id: { in: entryUserIds } },
        include: {
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              empId: true
            }
          }
        }
      });

      const dataEntryFormatted = dataEntryLeaderboard.map(item => {
        const user = entryUsers.find(u => u.id === item.createdBy);
        return {
          staffId: item.createdBy,
          staffName: user?.employeeDetails
            ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
            : user?.email || 'Unknown',
          staffEmail: user?.email,
          empId: user?.employeeDetails?.empId,
          count: item._count.id
        };
      });

      // 2. Data Approval Leaderboard
      const dataApprovalLeaderboard = await prisma.studentDetails.groupBy({
        by: ['dataApprovedById'],
        where: {
          dataApprovedById: { not: null },
          dataApprovedAt: dateFilter.createdAt || undefined
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20
      });

      // Get user details for approval leaderboard
      const approvalUserIds = dataApprovalLeaderboard
        .map(item => item.dataApprovedById)
        .filter((id): id is string => id !== null);

      const approvalUsers = await prisma.userLogin.findMany({
        where: { id: { in: approvalUserIds } },
        include: {
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              empId: true
            }
          }
        }
      });

      const dataApprovalFormatted = dataApprovalLeaderboard.map(item => {
        const user = approvalUsers.find(u => u.id === item.dataApprovedById);
        return {
          staffId: item.dataApprovedById,
          staffName: user?.employeeDetails
            ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
            : user?.email || 'Unknown',
          staffEmail: user?.email,
          empId: user?.employeeDetails?.empId,
          count: item._count.id
        };
      });

      // 3. Photo Capture Leaderboard
      const photoCaptureLeaderboard = await prisma.studentDetails.groupBy({
        by: ['photoCapturedBy'],
        where: {
          photoCapturedBy: { not: null },
          photoCapturedAt: dateFilter.createdAt || undefined
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20
      });

      const photoCaptureUserIds = photoCaptureLeaderboard
        .map(item => item.photoCapturedBy)
        .filter((id): id is string => id !== null);

      const photoCaptureUsers = await prisma.userLogin.findMany({
        where: { id: { in: photoCaptureUserIds } },
        include: {
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              empId: true
            }
          }
        }
      });

      const photoCaptureFormatted = photoCaptureLeaderboard.map(item => {
        const user = photoCaptureUsers.find(u => u.id === item.photoCapturedBy);
        return {
          staffId: item.photoCapturedBy,
          staffName: user?.employeeDetails
            ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
            : user?.email || 'Unknown',
          staffEmail: user?.email,
          empId: user?.employeeDetails?.empId,
          count: item._count.id
        };
      });

      // 4. Card Print Leaderboard - Count cards printed for students
      const cardPrintLeaderboard = await prisma.card.groupBy({
        by: ['printedBy'],
        where: {
          printedBy: { not: null },
          studentId: { not: null },
          printedAt: dateFilter.createdAt || undefined
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20
      });

      // Get user details for print leaderboard
      const printUserIds = cardPrintLeaderboard
        .map(item => item.printedBy)
        .filter((id): id is string => id !== null);

      const printUsers = await prisma.userLogin.findMany({
        where: { id: { in: printUserIds } },
        include: {
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              empId: true
            }
          }
        }
      });

      const cardPrintFormatted = cardPrintLeaderboard.map(item => {
        const user = printUsers.find(u => u.id === item.printedBy);
        return {
          staffId: item.printedBy,
          staffName: user?.employeeDetails
            ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
            : user?.email || 'Unknown',
          staffEmail: user?.email,
          empId: user?.employeeDetails?.empId,
          count: item._count.id
        };
      });

      // 5. Card Issue Leaderboard
      const cardIssueLeaderboard = await prisma.card.groupBy({
        by: ['issuedById'],
        where: {
          issuedById: { not: null },
          studentId: { not: null },
          issuedAt: dateFilter.createdAt || undefined
        },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 20
      });

      const issueUserIds = cardIssueLeaderboard
        .map(item => item.issuedById)
        .filter((id): id is string => id !== null);

      const issueUsers = await prisma.userLogin.findMany({
        where: { id: { in: issueUserIds } },
        include: {
          employeeDetails: {
            select: {
              firstName: true,
              lastName: true,
              empId: true
            }
          }
        }
      });

      const cardIssueFormatted = cardIssueLeaderboard.map(item => {
        const user = issueUsers.find(u => u.id === item.issuedById);
        return {
          staffId: item.issuedById,
          staffName: user?.employeeDetails
            ? `${user.employeeDetails.firstName} ${user.employeeDetails.lastName || ''}`
            : user?.email || 'Unknown',
          staffEmail: user?.email,
          empId: user?.employeeDetails?.empId,
          count: item._count.id
        };
      });

      res.json({
        success: true,
        data: {
          dataEntry: dataEntryFormatted,
          dataApproval: dataApprovalFormatted,
          photoCapture: photoCaptureFormatted,
          cardPrint: cardPrintFormatted,
          cardIssue: cardIssueFormatted
        }
      });
    } catch (error) {
      console.error('Student leaderboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch student leaderboard'
      });
    }
  }

  /**
   * Faculty Leaderboard - For HR Teaching department
   */
  async getFacultyLeaderboard(req: AuthenticatedRequest, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      // Build date filter
      const dateFilter = startDate && endDate ? {
        createdAt: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      } : {};

      // For now, return placeholder data until HR staff tracking is fully implemented
      // Similar structure to student leaderboard but querying hr_teaching_staff_details

      res.json({
        success: true,
        data: {
          dataEntry: [],
          dataApproval: [],
          photoCapture: [],
          cardPrint: [],
          cardIssue: []
        }
      });
    } catch (error) {
      console.error('Faculty leaderboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch faculty leaderboard'
      });
    }
  }

  /**
   * Staff Leaderboard - For HR Non-Teaching department
   */
  async getStaffLeaderboard(req: AuthenticatedRequest, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      // Build date filter
      const dateFilter = startDate && endDate ? {
        createdAt: {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        }
      } : {};

      // For now, return placeholder data until HR staff tracking is fully implemented
      // Similar structure to student leaderboard but querying hr_non_teaching_staff_details

      res.json({
        success: true,
        data: {
          dataEntry: [],
          dataApproval: [],
          photoCapture: [],
          cardPrint: [],
          cardIssue: []
        }
      });
    } catch (error) {
      console.error('Staff leaderboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch staff leaderboard'
      });
    }
  }
}