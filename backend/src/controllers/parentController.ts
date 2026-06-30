import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PermissionCheckRequest } from '../middlewares/permissions';
import { auditCreate, auditUpdate, auditDelete } from '../services/auditService';

const prisma = new PrismaClient();

export class ParentController {
  // Get all parents for a specific student
  static async getParentsByStudent(req: PermissionCheckRequest, res: Response) {
    try {
      const { studentId } = req.params;

      // First verify the student exists
      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      const parents = await prisma.parentDetails.findMany({
        where: { 
          studentId: studentId,
          isActive: true
        },
        include: {
          student: {
            select: {
              firstName: true,
              lastName: true,
              studentId: true
            }
          }
        },
        orderBy: [
          { isPrimaryContact: 'desc' },
          { createdAt: 'asc' }
        ]
      });

      res.json({
        success: true,
        data: parents,
        count: parents.length
      });
    } catch (error) {
      console.error('Error fetching parents:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch parents'
      });
    }
  }

  // Get all parents with pagination and filtering
  static async getParents(req: PermissionCheckRequest, res: Response) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search = '', 
        relationship = '',
        studentId = '',
        primaryContactOnly = ''
      } = req.query;

      const offset = (Number(page) - 1) * Number(limit);

      // Build where clause
      const whereClause: any = {
        isActive: true,
        AND: []
      };

      if (search) {
        whereClause.AND.push({
          OR: [
            { firstName: { contains: search as string, mode: 'insensitive' } },
            { lastName: { contains: search as string, mode: 'insensitive' } },
            { email: { contains: search as string, mode: 'insensitive' } },
            { phone: { contains: search as string, mode: 'insensitive' } },
            { student: { 
              OR: [
                { firstName: { contains: search as string, mode: 'insensitive' } },
                { lastName: { contains: search as string, mode: 'insensitive' } },
                { studentId: { contains: search as string, mode: 'insensitive' } }
              ]
            }}
          ]
        });
      }

      if (relationship) {
        whereClause.AND.push({ relationship: relationship as string });
      }

      if (studentId) {
        whereClause.AND.push({ studentId: studentId as string });
      }

      if (primaryContactOnly === 'true') {
        whereClause.AND.push({ isPrimaryContact: true });
      }

      const [parents, totalCount] = await Promise.all([
        prisma.parentDetails.findMany({
          where: whereClause.AND.length > 0 ? whereClause : { isActive: true },
          include: {
            student: {
              select: {
                firstName: true,
                lastName: true,
                studentId: true,
                section: {
                  select: {
                    sectionName: true,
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
              }
            }
          },
          orderBy: [
            { isPrimaryContact: 'desc' },
            { createdAt: 'desc' }
          ],
          skip: offset,
          take: Number(limit)
        }),
        prisma.parentDetails.count({ 
          where: whereClause.AND.length > 0 ? whereClause : { isActive: true } 
        })
      ]);

      res.json({
        success: true,
        data: parents,
        pagination: {
          currentPage: Number(page),
          totalPages: Math.ceil(totalCount / Number(limit)),
          totalItems: totalCount,
          itemsPerPage: Number(limit)
        }
      });
    } catch (error) {
      console.error('Error fetching parents:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch parents'
      });
    }
  }

  // Get a specific parent by ID
  static async getParentById(req: PermissionCheckRequest, res: Response) {
    try {
      const { parentId } = req.params;

      const parent = await prisma.parentDetails.findUnique({
        where: { id: parentId },
        include: {
          student: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              studentId: true,
              section: {
                select: {
                  sectionName: true,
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
            }
          }
        }
      });

      if (!parent) {
        return res.status(404).json({
          success: false,
          error: 'Parent not found'
        });
      }

      res.json({
        success: true,
        data: parent
      });
    } catch (error) {
      console.error('Error fetching parent:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch parent'
      });
    }
  }

  // Create a new parent
  static async createParent(req: PermissionCheckRequest, res: Response) {
    try {
      const {
        studentId,
        relationship,
        firstName,
        lastName,
        occupation,
        organization,
        phone,
        email,
        address,
        isPrimaryContact = false
      } = req.body;

      // Validate required fields
      if (!studentId || !relationship || !firstName) {
        return res.status(400).json({
          success: false,
          error: 'Student ID, relationship, and first name are required'
        });
      }

      // Verify the student exists
      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      // If this is being set as primary contact, update existing primary contacts
      if (isPrimaryContact) {
        await prisma.parentDetails.updateMany({
          where: { 
            studentId: studentId,
            isPrimaryContact: true 
          },
          data: { isPrimaryContact: false }
        });
      }

      // Create the parent
      const parent = await prisma.parentDetails.create({
        data: {
          studentId,
          relationship,
          firstName,
          lastName: lastName || null,
          occupation: occupation || null,
          organization: organization || null,
          phone: phone || null,
          email: email || null,
          address: address || null,
          isPrimaryContact,
          isActive: true,
          metadata: {}
        },
        include: {
          student: {
            select: {
              firstName: true,
              lastName: true,
              studentId: true
            }
          }
        }
      });

      res.status(201).json({
        success: true,
        data: parent,
        message: 'Parent created successfully'
      });

      // Audit log for parent creation (fire and forget)
      auditCreate(req, 'parent', parent.id, {
        studentId: parent.studentId,
        relationship: parent.relationship,
        firstName: parent.firstName,
        lastName: parent.lastName,
        isPrimaryContact: parent.isPrimaryContact
      }).catch(err => console.error('[Audit] Failed to log parent creation:', err));
    } catch (error: any) {
      console.error('Error creating parent:', error);
      
      if (error.code === 'P2002') {
        return res.status(400).json({
          success: false,
          error: 'A parent with this email already exists'
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to create parent'
      });
    }
  }

  // Update a parent
  static async updateParent(req: PermissionCheckRequest, res: Response) {
    try {
      const { parentId } = req.params;
      const {
        relationship,
        firstName,
        lastName,
        occupation,
        organization,
        phone,
        email,
        address,
        isPrimaryContact
      } = req.body;

      // Check if parent exists
      const existingParent = await prisma.parentDetails.findUnique({
        where: { id: parentId }
      });

      if (!existingParent) {
        return res.status(404).json({
          success: false,
          error: 'Parent not found'
        });
      }

      // If this is being set as primary contact, update existing primary contacts
      if (isPrimaryContact && !existingParent.isPrimaryContact) {
        await prisma.parentDetails.updateMany({
          where: { 
            studentId: existingParent.studentId,
            isPrimaryContact: true 
          },
          data: { isPrimaryContact: false }
        });
      }

      // Update the parent
      const parent = await prisma.parentDetails.update({
        where: { id: parentId },
        data: {
          relationship: relationship || existingParent.relationship,
          firstName: firstName || existingParent.firstName,
          lastName: lastName !== undefined ? lastName : existingParent.lastName,
          occupation: occupation !== undefined ? occupation : existingParent.occupation,
          organization: organization !== undefined ? organization : existingParent.organization,
          phone: phone !== undefined ? phone : existingParent.phone,
          email: email !== undefined ? email : existingParent.email,
          address: address !== undefined ? address : existingParent.address,
          isPrimaryContact: isPrimaryContact !== undefined ? isPrimaryContact : existingParent.isPrimaryContact,
          updatedAt: new Date()
        },
        include: {
          student: {
            select: {
              firstName: true,
              lastName: true,
              studentId: true
            }
          }
        }
      });

      res.json({
        success: true,
        data: parent,
        message: 'Parent updated successfully'
      });

      // Audit log for parent update (fire and forget)
      auditUpdate(req, 'parent', parentId,
        { 
          firstName: existingParent.firstName, 
          lastName: existingParent.lastName,
          relationship: existingParent.relationship,
          isPrimaryContact: existingParent.isPrimaryContact
        },
        { 
          firstName: parent.firstName, 
          lastName: parent.lastName,
          relationship: parent.relationship,
          isPrimaryContact: parent.isPrimaryContact
        }
      ).catch(err => console.error('[Audit] Failed to log parent update:', err));
    } catch (error: any) {
      console.error('Error updating parent:', error);
      
      if (error.code === 'P2002') {
        return res.status(400).json({
          success: false,
          error: 'Email already exists for another parent'
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to update parent'
      });
    }
  }

  // Delete a parent (soft delete)
  static async deleteParent(req: PermissionCheckRequest, res: Response) {
    try {
      const { parentId } = req.params;

      // Check if parent exists
      const existingParent = await prisma.parentDetails.findUnique({
        where: { id: parentId }
      });

      if (!existingParent) {
        return res.status(404).json({
          success: false,
          error: 'Parent not found'
        });
      }

      // Soft delete by setting isActive to false
      await prisma.parentDetails.update({
        where: { id: parentId },
        data: { 
          isActive: false,
          updatedAt: new Date()
        }
      });

      // Audit log for parent deletion (fire and forget)
      auditDelete(req, 'parent', parentId, {
        firstName: existingParent.firstName,
        lastName: existingParent.lastName,
        studentId: existingParent.studentId
      }).catch(err => console.error('[Audit] Failed to log parent deletion:', err));

      res.json({
        success: true,
        message: 'Parent deleted successfully'
      });
    } catch (error: any) {
      console.error('Error deleting parent:', error);
      
      if (error.code === 'P2025') {
        return res.status(404).json({
          success: false,
          error: 'Parent not found'
        });
      }

      res.status(500).json({
        success: false,
        error: 'Failed to delete parent'
      });
    }
  }

  // Get parent statistics
  static async getParentStats(req: PermissionCheckRequest, res: Response) {
    try {
      const [
        totalParents,
        primaryContacts,
        relationshipStats,
        recentParents
      ] = await Promise.all([
        prisma.parentDetails.count({ where: { isActive: true } }),
        prisma.parentDetails.count({ 
          where: { isActive: true, isPrimaryContact: true } 
        }),
        prisma.parentDetails.groupBy({
          by: ['relationship'],
          where: { isActive: true },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } }
        }),
        prisma.parentDetails.count({
          where: {
            isActive: true,
            createdAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
            }
          }
        })
      ]);

      res.json({
        success: true,
        data: {
          totalParents,
          primaryContacts,
          relationshipBreakdown: relationshipStats.map(stat => ({
            relationship: stat.relationship,
            count: stat._count.id
          })),
          recentParentsCount: recentParents
        }
      });
    } catch (error) {
      console.error('Error fetching parent statistics:', error);
      res.status(500).json({
        success: false, 
        error: 'Failed to fetch parent statistics'
      });
    }
  }
}