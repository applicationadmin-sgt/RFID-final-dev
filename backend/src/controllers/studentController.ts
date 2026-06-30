import { Request, Response } from 'express';
import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { 
  auditCreate, 
  auditUpdate, 
  auditApprove, 
  auditReject,
  auditUpload,
  auditCardOperation,
  auditService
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

  if (fields.some((field) => field.includes('registrationno') || field.includes('registration_no'))) {
    return 'Registration number already exists';
  }
  if (fields.some((field) => field.includes('uid'))) {
    return 'UID already exists';
  }
  if (fields.some((field) => field.includes('email'))) {
    return 'Email already exists';
  }
  if (fields.some((field) => field.includes('phone'))) {
    return 'Phone number already exists';
  }

  return 'Duplicate value detected for a unique field.';
};

export class StudentController {
  /**
   * Helper function to check if user has permission
   */
  private hasPermission(user: any, permission: string): boolean {
    // Check if user is superadmin (has all permissions)
    if (user.role === 'superadmin') return true;
    
    // Check department permissions
    if (!user.departmentPermissions || !Array.isArray(user.departmentPermissions)) return false;

    // Check if any department permission includes the required permission
    return user.departmentPermissions.some((deptPerm: any) => {
      const perms = deptPerm.permissions;
      if (!perms) return false;

      // If permissions are stored as array (['student_data_entry_edit', ...])
      if (Array.isArray(perms)) {
        return perms.includes(permission);
      }

      // If permissions are stored as an object with keys
      if (typeof perms === 'object') {
        // e.g., { student_data_entry_edit: true }
        return !!perms[permission];
      }

      return false;
    });
  }

  /**
   * Add new student (requires approval)
   */
  async createStudent(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      console.log('POST /api/students - Request body:', req.body);
      console.log('User:', user);
      
      // Check if user has permission to add students
      if (!this.hasPermission(user, 'student_data_entry_edit')) {
        console.log('Permission check failed for user:', user.id, 'role:', user.role);
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to add students'
        });
      }

      console.log('Checking permission: student_data_entry_edit for user role:', user.role);
      console.log('Permission check result: true');

      const {
        firstName,
        middleName,
        lastName,
        registrationNo,
        phone,
        email,
        address,
        bloodGroup,
        facultyId,
        departmentId,
        programId,
        batchStartDate,
        expiryDate
      } = req.body;

      console.log('Extracted fields:', { firstName, registrationNo, phone, email, address, bloodGroup, facultyId, departmentId, programId, batchStartDate, expiryDate });

      // Validation
      if (!firstName || !registrationNo || !phone || !email || !address || !bloodGroup || !facultyId || !departmentId || !programId) {
        console.log('Validation failed - missing fields');
        return res.status(400).json({
          success: false,
          error: 'Missing required fields'
        });
      }
      console.log('Required fields validation passed');

      // Email validation - must be Gmail
      console.log('Validating email:', email);
      if (!email.toLowerCase().includes('@gmail.com')) {
        console.log('Email validation failed - not Gmail');
        return res.status(400).json({
          success: false,
          error: 'Email must be a Gmail address'
        });
      }
      console.log('Email validation passed');

      // Phone validation - must be 10 digits
      console.log('Validating phone:', phone);
      if (!/^\d{10}$/.test(phone)) {
        console.log('Phone validation failed - not 10 digits');
        return res.status(400).json({
          success: false,
          error: 'Phone number must be exactly 10 digits'
        });
      }
      console.log('Phone validation passed');

      // Check if registration number already exists
      console.log('Checking existing registration number:', registrationNo);
      const existingByRegNo = await prisma.studentDetails.findFirst({
        where: { registrationNo }
      });

      if (existingByRegNo) {
        console.log('Registration number already exists');
        return res.status(409).json({
          success: false,
          error: 'Registration number already exists'
        });
      }
      console.log('Registration number is unique');

      // Check if email already exists
      console.log('Checking existing email:', email);
      const existingByEmail = await prisma.studentDetails.findFirst({
        where: { email }
      });

      if (existingByEmail) {
        console.log('Email already exists');
        return res.status(409).json({
          success: false,
          error: 'Email already exists'
        });
      }
      console.log('Email is unique');

      // Check if phone number already exists
      console.log('Checking existing phone:', phone);
      const existingByPhone = await prisma.studentDetails.findFirst({
        where: { phone }
      });

      if (existingByPhone) {
        console.log('Phone number already exists');
        return res.status(409).json({
          success: false,
          error: 'Phone number already exists'
        });
      }
      console.log('Phone number is unique');

      // Verify that faculty, department, and program exist and are related
      console.log('Verifying program hierarchy:', { facultyId, departmentId, programId });
      const program = await prisma.program.findFirst({
        where: {
          id: programId,
          departmentId: departmentId,
          department: {
            facultyId: facultyId
          },
          isActive: true
        },
        include: {
          department: {
            include: {
              faculty: true
            }
          }
        }
      });

      if (!program) {
        console.log('Program not found or invalid hierarchy');
        return res.status(400).json({
          success: false,
          error: 'Invalid faculty, department, or program selection'
        });
      }
      console.log('Program found:', program.programName);

      // Get default section for the program, create if doesn't exist
      console.log('Looking for section for program:', programId);
      let defaultSection = await prisma.section.findFirst({
        where: { programId }
      });

      if (!defaultSection) {
        console.log('No section found, creating default section for program:', programId);
        // Create a default section
        defaultSection = await prisma.section.create({
          data: {
            sectionName: 'Default Section A',
            sectionCode: 'A',
            programId: programId,
            academicYear: '2024-25',
            semester: 1,
            batchYear: 2024,
            capacity: 60,
            currentStrength: 0,
            status: 'active'
          }
        });
        console.log('Created default section:', defaultSection.id);
      } else {
        console.log('Section found:', defaultSection.id);
      }

      // Create student record and UserLogin account in a transaction
      // Auto-approve if created by superadmin
      const isSuperAdmin = user.role === 'superadmin';
      const entryStatus = isSuperAdmin ? 'approved' : 'pending';
      const accountStatus = isSuperAdmin ? 'active' : 'inactive';
      
      console.log('Creating student record and user login account...');
      console.log('Created by superadmin:', isSuperAdmin, '- Status:', entryStatus);
      
      const result = await prisma.$transaction(async (tx) => {
        // First create UserLogin account
        const hashedPassword = await bcrypt.hash(phone, 10); // Phone as initial password
        const studentId = registrationNo.trim(); // Use registration number as UID
        
        const userLogin = await tx.userLogin.create({
          data: {
            uid: studentId,
            email: email.toLowerCase().trim(),
            phone: phone.trim(),
            passwordHash: hashedPassword,
            role: 'student',
            status: accountStatus // Active if superadmin, inactive otherwise
          }
        });

        // Then create student record linked to UserLogin
        const student = await tx.studentDetails.create({
          data: {
            studentId: studentId,
            userLoginId: userLogin.id, // Link to UserLogin account
            firstName: firstName.trim(),
            middleName: middleName?.trim() || null,
            lastName: lastName?.trim() || null,
            registrationNo: registrationNo.trim(),
            phone: phone.trim(),
            email: email.toLowerCase().trim(),
            address: address.trim(),
            bloodGroup: bloodGroup.trim(),
            programId,
            sectionId: defaultSection.id, // Use default section
            batchStartDate: batchStartDate?.trim() || null,
            expiryDate: expiryDate?.trim() || null,
            dataEntryStatus: entryStatus, // Approved if superadmin, pending otherwise
            isActive: isSuperAdmin, // Active if superadmin
            createdBy: user.id, // Track who created this entry
            dataApprovedById: isSuperAdmin ? user.id : null, // Set approver if superadmin
            dataApprovedAt: isSuperAdmin ? new Date() : null, // Set approval time if superadmin
            metadata: {
              createdBy: user.id,
              createdAt: new Date().toISOString(),
              autoApprovedBySuperadmin: isSuperAdmin
            }
          },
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
        });

        return { student, userLogin };
      });

      const student = result.student;

      // Audit log: Student creation
      await auditCreate(req, 'student', student.id, {
        studentId: student.studentId,
        firstName: student.firstName,
        lastName: student.lastName,
        registrationNo: student.registrationNo,
        programId: student.programId,
        dataEntryStatus: student.dataEntryStatus,
        autoApprovedBySuperadmin: isSuperAdmin,
      });

      res.status(201).json({
        success: true,
        message: isSuperAdmin 
          ? 'Student added and approved successfully.'
          : 'Student added successfully. Entry is pending approval.',
        data: {
          id: student.id,
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          registrationNo: student.registrationNo,
          email: student.email,
          phone: student.phone,
          status: student.dataEntryStatus,
          program: {
            name: student.program?.programName,
            department: {
              name: student.program?.department?.departmentName,
              faculty: {
                name: student.program?.department?.faculty?.facultyName
              }
            }
          }
        }
      });

    } catch (error: any) {
      console.error('Error adding student:', error);

      // Handle Prisma unique constraint violations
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

        const derived = deriveUniqueConstraintMessage(error);

        let message = derived || 'Duplicate value detected for a unique field.';
        if (!derived && normalizedTargets.length) {
          if (normalizedTargets.some(field => field.includes('registrationno') || field.includes('registration_no'))) {
            message = 'Registration number already exists';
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

      // Foreign key constraint
      if (prismaCode === 'P2003') {
        return res.status(400).json({
          success: false,
          error: 'Invalid reference data (program, department, or faculty does not exist).'
        });
      }

      const genericMessage = error instanceof Error
        ? error.message
        : 'Failed to add student due to an unknown error';

      res.status(500).json({
        success: false,
        error: genericMessage || 'Failed to add student',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }

  /**
   * Bulk add students (requires approval) - ALL-OR-NOTHING
   * Validates ALL students first, then creates ALL in a single transaction.
   * If any student fails validation, NONE are created.
   */
  async createBulkStudents(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      console.log('POST /api/students/bulk - Request body:', req.body);
      console.log('User:', user);
      
      // Check if user has permission to add students
      if (!this.hasPermission(user, 'student_data_entry_edit')) {
        console.log('Permission check failed for user:', user.id, 'role:', user.role);
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to add students'
        });
      }

      const { students } = req.body;
      
      if (!students || !Array.isArray(students) || students.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid student data. Expected array of students.'
        });
      }

      // Auto-approve if created by superadmin
      const isSuperAdmin = user.role === 'superadmin';
      const entryStatus = isSuperAdmin ? 'approved' : 'pending';
      const accountStatus = isSuperAdmin ? 'active' : 'inactive';
      
      console.log('Processing bulk students (all-or-nothing). Created by superadmin:', isSuperAdmin, '- Status:', entryStatus);
      
      // ===== PHASE 1: VALIDATE ALL STUDENTS FIRST =====
      const validationErrors: string[] = [];
      const validatedStudents: any[] = [];

      for (let i = 0; i < students.length; i++) {
        const studentData = students[i];
        const studentErrors: string[] = [];
        
        const {
          firstName,
          middleName,
          lastName,
          registrationNo,
          phone,
          email,
          address,
          bloodGroup,
          facultyId,
          departmentId,
          programId,
          batchStartDate,
          expiryDate
        } = studentData;

        console.log(`Validating student ${i + 1}/${students.length}:`, { firstName, registrationNo, email, batchStartDate, expiryDate });

        // Required fields validation
        if (!firstName || !registrationNo || !phone || !email || !address || !bloodGroup || !facultyId || !departmentId || !programId) {
          studentErrors.push(`Missing required fields`);
        }

        // Email validation - must include Gmail
        if (email && !email.toLowerCase().includes('@gmail.com')) {
          studentErrors.push(`Email must be a Gmail address`);
        }

        // Phone validation - must be 10 digits
        if (phone && !/^\d{10}$/.test(phone)) {
          studentErrors.push(`Phone number must be exactly 10 digits`);
        }

        // Check if registration number already exists in DB
        if (registrationNo) {
          const existingByRegNo = await prisma.studentDetails.findFirst({
            where: { registrationNo }
          });
          if (existingByRegNo) {
            studentErrors.push(`Registration number ${registrationNo} already exists in database`);
          }
        }

        // Check if email already exists in DB
        if (email) {
          const existingByEmail = await prisma.studentDetails.findFirst({
            where: { email: email.toLowerCase() }
          });
          if (existingByEmail) {
            studentErrors.push(`Email already exists in database`);
          }
        }

        // Check if phone number already exists in DB
        if (phone) {
          const existingByPhone = await prisma.studentDetails.findFirst({
            where: { phone }
          });
          if (existingByPhone) {
            studentErrors.push(`Phone number already exists in database`);
          }
        }

        // Verify that program exists
        let program = null;
        if (programId && departmentId && facultyId) {
          program = await prisma.program.findFirst({
            where: {
              id: programId,
              departmentId: departmentId,
              department: {
                facultyId: facultyId
              },
              isActive: true
            },
            include: {
              department: {
                include: {
                  faculty: true
                }
              }
            }
          });

          if (!program) {
            studentErrors.push(`Invalid faculty, department, or program selection`);
          }
        }

        if (studentErrors.length > 0) {
          validationErrors.push(`Row ${i + 1} (${registrationNo || firstName || 'Unknown'}): ${studentErrors.join('; ')}`);
        }

        validatedStudents.push({ ...studentData, program });
      }

      // ===== IF ANY VALIDATION ERRORS, REJECT ALL =====
      if (validationErrors.length > 0) {
        console.log(`Bulk upload rejected: ${validationErrors.length} validation error(s) found`);
        return res.status(400).json({
          success: false,
          error: `Bulk upload failed. ${validationErrors.length} student(s) have errors. No students were created.`,
          errors: validationErrors,
          data: {
            successful: 0,
            failed: validationErrors.length,
            total: students.length
          }
        });
      }

      // ===== PHASE 2: CREATE ALL STUDENTS IN A SINGLE TRANSACTION =====
      console.log(`All ${students.length} students passed validation. Creating in single transaction...`);

      const results = await prisma.$transaction(async (tx) => {
        const createdStudents = [];

        for (let i = 0; i < validatedStudents.length; i++) {
          const studentData = validatedStudents[i];
          const {
            firstName,
            middleName,
            lastName,
            registrationNo,
            phone,
            email,
            address,
            bloodGroup,
            programId,
            batchStartDate,
            expiryDate
          } = studentData;

          // Get or create default section for the program
          let defaultSection = await tx.section.findFirst({
            where: { programId }
          });

          if (!defaultSection) {
            defaultSection = await tx.section.create({
              data: {
                sectionName: 'Default Section A',
                sectionCode: 'A',
                programId: programId,
                academicYear: '2024-25',
                semester: 1,
                batchYear: 2024,
                capacity: 60,
                currentStrength: 0,
                status: 'active'
              }
            });
          }

          // Create UserLogin account
          const hashedPassword = await bcrypt.hash(phone, 10);
          const studentId = registrationNo.trim();
          
          const userLogin = await tx.userLogin.create({
            data: {
              uid: studentId,
              email: email.toLowerCase().trim(),
              phone: phone.trim(),
              passwordHash: hashedPassword,
              role: 'student',
              status: accountStatus
            }
          });

          // Create student record linked to UserLogin
          const student = await tx.studentDetails.create({
            data: {
              studentId: studentId,
              userLoginId: userLogin.id,
              firstName: firstName.trim(),
              middleName: middleName?.trim() || null,
              lastName: lastName?.trim() || null,
              registrationNo: registrationNo.trim(),
              phone: phone.trim(),
              email: email.toLowerCase().trim(),
              address: address.trim(),
              bloodGroup: bloodGroup.trim(),
              programId,
              sectionId: defaultSection.id,
              batchStartDate: batchStartDate?.trim() || null,
              expiryDate: expiryDate?.trim() || null,
              dataEntryStatus: entryStatus,
              isActive: isSuperAdmin,
              createdBy: user.id,
              dataApprovedById: isSuperAdmin ? user.id : null,
              dataApprovedAt: isSuperAdmin ? new Date() : null,
              metadata: {
                createdBy: user.id,
                createdAt: new Date().toISOString(),
                autoApprovedBySuperadmin: isSuperAdmin,
                bulkUpload: true
              }
            },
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
          });

          createdStudents.push(student);
          console.log(`Created student ${i + 1}/${validatedStudents.length}: ${firstName} ${lastName || ''}`);
        }

        return createdStudents;
      });

      // Audit log for each created student (outside transaction)
      for (const student of results) {
        await auditCreate(req, 'student', student.id, {
          studentId: student.studentId,
          firstName: student.firstName,
          lastName: student.lastName,
          registrationNo: student.registrationNo,
          programId: student.programId,
          dataEntryStatus: student.dataEntryStatus,
          autoApprovedBySuperadmin: isSuperAdmin,
          bulkUpload: true,
        });
      }

      const responseStudents = results.map(student => ({
        id: student.id,
        firstName: student.firstName,
        middleName: student.middleName,
        lastName: student.lastName,
        registrationNo: student.registrationNo,
        email: student.email,
        phone: student.phone,
        status: student.dataEntryStatus
      }));

      res.status(201).json({
        success: true,
        message: `Bulk upload successful. All ${results.length} students created.`,
        data: {
          successful: results.length,
          failed: 0,
          total: students.length,
          students: responseStudents
        }
      });

    } catch (error: any) {
      console.error('Error in bulk student upload:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process bulk student upload. No students were created.'
      });
    }
  }

  /**
   * Update existing student (requires approval)
   */
  async updateStudent(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      // Check if user has permission to edit students
      if (!this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to edit students'
        });
      }

      const {
        firstName,
        middleName,
        lastName,
        registrationNo,
        phone,
        email,
        address,
        bloodGroup,
        facultyId,
        departmentId,
        programId,
        batchStartDate,
        expiryDate
      } = req.body;

      // Check if student exists
      const existingStudent = await prisma.studentDetails.findUnique({
        where: { id },
        include: {
          program: {
            include: {
              department: {
                include: {
                  faculty: true
                }
              }
            }
          },
          cards: {
            select: { isPrinted: true }
          }
        }
      });

      if (!existingStudent) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      // Validation
      if (!firstName || !registrationNo || !phone || !email || !address || !bloodGroup || !facultyId || !departmentId || !programId) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields'
        });
      }

      // Email validation - must be Gmail
      if (!email.toLowerCase().includes('@gmail.com')) {
        return res.status(400).json({
          success: false,
          error: 'Email must be a Gmail address'
        });
      }

      // Phone validation - must be 10 digits
      if (!/^\d{10}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          error: 'Phone number must be exactly 10 digits'
        });
      }

      // Check if registration number already exists (excluding current student)
      const existingByRegNo = await prisma.studentDetails.findFirst({
        where: { 
          registrationNo,
          id: { not: id }
        }
      });

      if (existingByRegNo) {
        return res.status(409).json({
          success: false,
          error: 'Registration number already exists'
        });
      }

      // Check if email already exists (excluding current student)
      const existingByEmail = await prisma.studentDetails.findFirst({
        where: { 
          email: email.toLowerCase().trim(),
          id: { not: id }
        }
      });

      if (existingByEmail) {
        return res.status(409).json({
          success: false,
          error: 'Email already exists'
        });
      }

      // Check if phone number already exists (excluding current student)
      const existingByPhone = await prisma.studentDetails.findFirst({
        where: { 
          phone: phone.trim(),
          id: { not: id }
        }
      });

      if (existingByPhone) {
        return res.status(409).json({
          success: false,
          error: 'Phone number already exists'
        });
      }

      // Verify that faculty, department, and program exist and are related
      const program = await prisma.program.findFirst({
        where: {
          id: programId,
          departmentId: departmentId,
          department: {
            facultyId: facultyId
          },
          isActive: true
        },
        include: {
          department: {
            include: {
              faculty: true
            }
          }
        }
      });

      if (!program) {
        return res.status(400).json({
          success: false,
          error: 'Invalid faculty, department, or program selection'
        });
      }

      // Update student record (set to pending approval if it was previously approved)
      const updatedStudent = await prisma.studentDetails.update({
        where: { id },
        data: {
          firstName: firstName.trim(),
          middleName: middleName?.trim() || null,
          lastName: lastName?.trim() || null,
          registrationNo: registrationNo.trim(),
          phone: phone.trim(),
          email: email.toLowerCase().trim(),
          address: address.trim(),
          bloodGroup: bloodGroup.trim(),
          programId,
          batchStartDate: batchStartDate?.trim() || null,
          expiryDate: expiryDate?.trim() || null,
          // Keep 'approved' status if student is already in the printing stage
          // (cardPrintAllowed = true means they are in the print queue)
          dataEntryStatus: (
            existingStudent.dataEntryStatus === 'approved' &&
            !existingStudent.cardPrintAllowed
          ) ? 'pending' : existingStudent.dataEntryStatus,
          updatedAt: new Date()
        },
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
      });

      // Update UserLogin account if email changed
      if (existingStudent.email !== email.toLowerCase().trim()) {
        await prisma.userLogin.updateMany({
          where: { 
            studentLogin: {
              id: id
            }
          },
          data: {
            email: email.toLowerCase().trim(),
            updatedAt: new Date()
          }
        });
      }

      // Update password if phone changed
      if (existingStudent.phone !== phone.trim()) {
        const hashedPassword = await bcrypt.hash(phone, 10);
        await prisma.userLogin.updateMany({
          where: { 
            studentLogin: {
              id: id
            }
          },
          data: {
            passwordHash: hashedPassword,
            updatedAt: new Date()
          }
        });
      }

      // Audit log: Student update
      await auditUpdate(
        req,
        'student',
        id,
        {
          firstName: existingStudent.firstName,
          lastName: existingStudent.lastName,
          registrationNo: existingStudent.registrationNo,
          programId: existingStudent.programId,
          dataEntryStatus: existingStudent.dataEntryStatus,
        },
        {
          firstName: updatedStudent.firstName,
          lastName: updatedStudent.lastName,
          registrationNo: updatedStudent.registrationNo,
          programId: updatedStudent.programId,
          dataEntryStatus: updatedStudent.dataEntryStatus,
        }
      );

      res.json({
        success: true,
        message: 'Student updated successfully. Changes are pending approval.',
        data: {
          id: updatedStudent.id,
          firstName: updatedStudent.firstName,
          middleName: updatedStudent.middleName,
          lastName: updatedStudent.lastName,
          registrationNo: updatedStudent.registrationNo,
          email: updatedStudent.email,
          phone: updatedStudent.phone,
          dataEntryStatus: updatedStudent.dataEntryStatus,
          program: updatedStudent.program ? {
            name: updatedStudent.program.programName,
            department: {
              name: updatedStudent.program.department.departmentName,
              faculty: {
                name: updatedStudent.program.department.faculty.facultyName
              }
            }
          } : null
        }
      });

    } catch (error: any) {
      console.error('Error updating student:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update student'
      });
    }
  }

  /**
   * Search student by registration number
   */
  async searchStudent(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { registrationNo } = req.query;

      // Check if user has permission to view students
      if (!this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to search students'
        });
      }

      if (!registrationNo) {
        return res.status(400).json({
          success: false,
          error: 'Registration number is required'
        });
      }

      // Trim whitespace from registration number
      const trimmedRegNo = (registrationNo as string).trim();

      const student = await prisma.studentDetails.findFirst({
        where: { 
          registrationNo: trimmedRegNo
        },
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
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      res.json({
        success: true,
        data: {
          id: student.id,
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          registrationNo: student.registrationNo,
          email: student.email,
          phone: student.phone,
          address: student.address,
          bloodGroup: student.bloodGroup,
          batchStartDate: student.batchStartDate,
          expiryDate: student.expiryDate,
          photoPath: student.photoPath,
          dataEntryStatus: student.dataEntryStatus,
          cardPrintAllowed: student.cardPrintAllowed,
          isActive: student.isActive,
          programId: student.programId,
          program: student.program ? {
            id: student.program.id,
            name: student.program.programName,
            departmentId: student.program.departmentId,
            department: {
              id: student.program.department.id,
              name: student.program.department.departmentName,
              facultyId: student.program.department.facultyId,
              faculty: {
                id: student.program.department.faculty.id,
                name: student.program.department.faculty.facultyName
              }
            }
          } : null
        }
      });

    } catch (error: any) {
      console.error('Error searching student:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to search student'
      });
    }
  }

  /**
   * Get all students with filtering and pagination
   */
  async getAllStudents(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      // Check if user has permission to view students
      if (!this.hasPermission(user, 'student_data_entry_edit') && !this.hasPermission(user, 'approve_student_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view students'
        });
      }

      const { 
        search = '', 
        sectionId = '', 
        dataEntryStatus = '', 
        page = 1, 
        limit = 10 
      } = req.query;

      const skip = (Number(page) - 1) * Number(limit);

      // Build where clause
      const where: any = {};
      
      if (search) {
        where.OR = [
          { firstName: { contains: search as string, mode: 'insensitive' } },
          { middleName: { contains: search as string, mode: 'insensitive' } },
          { lastName: { contains: search as string, mode: 'insensitive' } },
          { registrationNo: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } },
        ];
      }

      if (dataEntryStatus) {
        where.dataEntryStatus = dataEntryStatus as string;
      }

      const [students, total] = await Promise.all([
        prisma.studentDetails.findMany({
          where,
          include: {
            program: {
              include: {
                department: {
                  include: {
                    faculty: true
                  }
                }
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
          orderBy: { createdAt: 'desc' },
          skip,
          take: Number(limit)
        }),
        prisma.studentDetails.count({ where })
      ]);

      res.json({
        success: true,
        data: {
          students: students.map(student => ({
            id: student.id,
            studentId: student.registrationNo,
            firstName: student.firstName,
            lastName: student.lastName,
            displayName: `${student.firstName} ${student.lastName}`,
            rollNumber: student.rollNumber,
            currentSemester: student.currentSemester || 1,
            dataEntryStatus: student.dataEntryStatus,
            photoCaptureAllowed: student.photoCaptureAllowed || false,
            cardPrintAllowed: student.cardPrintAllowed || false,
            photoPath: student.photoPath,
            admissionDate: student.admissionDate,
            parentContact: student.parentContact,
            emergencyContact: student.emergencyContact,
            address: student.address,
            createdAt: student.createdAt,
            isPrinted: student.cards && student.cards.length > 0 ? student.cards.some((card: any) => card.isPrinted) : false,
            issuedAt: student.cards && student.cards.length > 0 ? student.cards.find((card: any) => card.isPrinted)?.issuedAt || null : null,
            program: student.program ? {
              id: student.program.id,
              name: student.program.programName,
              programType: student.program.programType,
              department: {
                id: student.program.department.id,
                name: student.program.department.departmentName,
                faculty: {
                  id: student.program.department.faculty.id,
                  name: student.program.department.faculty.facultyName,
                  facultyType: student.program.department.faculty.facultyType
                }
              }
            } : null,
            dataApprovedBy: student.dataApprovedBy
          })),
          pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / Number(limit))
          }
        }
      });

    } catch (error: any) {
      console.error('Error fetching students:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch students',
        details: error.message
      });
    }
  }

  /**
   * Get students pending approval
   */
  async getPendingStudents(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      // Check if user has permission to approve students
      if (!this.hasPermission(user, 'approve_student_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view pending approvals'
        });
      }

      const { page = 1, limit = 10 } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      const [students, total] = await Promise.all([
        prisma.studentDetails.findMany({
          where: { dataEntryStatus: 'pending' },
          include: {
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
                id: true,
                uid: true,
                email: true
              }
            }
          },
          orderBy: { createdAt: 'desc' },
          skip,
          take: Number(limit)
        }),
        prisma.studentDetails.count({
          where: { dataEntryStatus: 'pending' }
        })
      ]);

      res.json({
        success: true,
        data: {
          students: students.map(student => ({
            id: student.id,
            firstName: student.firstName,
            middleName: student.middleName,
            lastName: student.lastName,
            registrationNo: student.registrationNo,
            email: student.email,
            phone: student.phone,
            dataEntryStatus: student.dataEntryStatus,
            createdAt: student.createdAt,
            batchStartDate: student.batchStartDate,
            expiryDate: student.expiryDate,
            program: student.program ? {
              name: student.program.programName,
              department: {
                name: student.program.department.departmentName,
                faculty: {
                  name: student.program.department.faculty.facultyName
                }
              }
            } : null
          })),
          pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / Number(limit))
          }
        }
      });

    } catch (error: any) {
      console.error('Error fetching pending students:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch pending students'
      });
    }
  }

  /**
   * Approve student entry
   */
  async approveStudent(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      // Check if user has permission to approve students
      if (!this.hasPermission(user, 'approve_student_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to approve students'
        });
      }

      const student = await prisma.studentDetails.findUnique({
        where: { id }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      if (student.dataEntryStatus !== 'pending') {
        return res.status(400).json({
          success: false,
          error: 'Student is not pending approval'
        });
      }

      // Update student status to approved
      // If student already has a photo, enable card printing
      const updateData: any = {
        dataEntryStatus: 'approved',
        isActive: true,
        dataApprovedById: user.id,
        dataApprovedAt: new Date()
      };

      if (student.photoPath) {
        updateData.cardPrintAllowed = true; // Enable card printing if photo already exists
      }

      await prisma.studentDetails.update({
        where: { id },
        data: updateData
      });

      // Activate user login account
      if (student.userLoginId) {
        await prisma.userLogin.update({
          where: { id: student.userLoginId },
          data: {
            status: 'active',
            updatedAt: new Date()
          }
        });
      }

      // Audit log: Student approval
      await auditApprove(
        req,
        'student',
        id,
        { dataEntryStatus: 'pending', isActive: false },
        { dataEntryStatus: 'approved', isActive: true },
        { 
          studentId: student.studentId,
          registrationNo: student.registrationNo,
          cardPrintAllowed: !!student.photoPath,
        }
      );

      res.json({
        success: true,
        message: 'Student approved successfully. Student can now login to the system.'
      });

    } catch (error: any) {
      console.error('Error approving student:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve student'
      });
    }
  }

  /**
   * Reject student entry
   */
  async rejectStudent(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      const { reason } = req.body;
      
      // Check if user has permission to approve students
      if (!this.hasPermission(user, 'approve_student_data')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to reject students'
        });
      }

      const student = await prisma.studentDetails.findUnique({
        where: { id }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      if (student.dataEntryStatus !== 'pending') {
        return res.status(400).json({
          success: false,
          error: 'Student is not pending approval'
        });
      }

      // Update student status to rejected
      await prisma.studentDetails.update({
        where: { id },
        data: {
          dataEntryStatus: 'rejected',
          approvalComments: reason || null,
          dataApprovedById: user.id,
          dataApprovedAt: new Date()
        }
      });

      // Deactivate user login account
      if (student.userLoginId) {
        await prisma.userLogin.update({
          where: { id: student.userLoginId },
          data: {
            status: 'inactive',
            updatedAt: new Date()
          }
        });
      }

      // Audit log: Student rejection
      await auditReject(
        req,
        'student',
        id,
        { dataEntryStatus: 'pending' },
        { dataEntryStatus: 'rejected', rejectionReason: reason },
        { 
          studentId: student.studentId,
          registrationNo: student.registrationNo,
        }
      );

      res.json({
        success: true,
        message: 'Student entry rejected successfully.'
      });

    } catch (error: any) {
      console.error('Error rejecting student:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject student'
      });
    }
  }

  /**
   * Get approved students ready for photo capture
   */
  async getApprovedStudents(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      
      // Check if user has permission to view approved students (allow superadmin)
      if (user.role !== 'superadmin' && !this.hasPermission(user, 'photo_capture') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to view approved students'
        });
      }

      const { search, page = 1, limit = 10, captured } = req.query;
      const skip = (Number(page) - 1) * Number(limit);

      // Build search filter
      const searchFilter: Prisma.StudentDetailsWhereInput = search ? {
        OR: [
          { firstName: { contains: search as string, mode: Prisma.QueryMode.insensitive } },
          { lastName: { contains: search as string, mode: Prisma.QueryMode.insensitive } },
          { registrationNo: { contains: search as string, mode: Prisma.QueryMode.insensitive } },
          { email: { contains: search as string, mode: Prisma.QueryMode.insensitive } }
        ]
      } : {};

      // Build photo filter based on captured parameter
      // captured='true' - only students with photos
      // captured='false' - only students without photos
      // captured not provided - all students
      const photoFilter: Prisma.StudentDetailsWhereInput = 
        captured === 'true' ? { photoPath: { not: null } } :
        captured === 'false' ? { photoPath: null } : {};

      const where: Prisma.StudentDetailsWhereInput = {
        dataEntryStatus: 'approved',
        isActive: true,
        ...searchFilter,
        ...photoFilter
      };

      // Define include for proper typing
      const includeRelations = {
        program: {
          include: {
            department: {
              include: {
                faculty: true
              }
            }
          }
        }
      } as const;

      // Get approved students with pagination
      const [students, total] = await Promise.all([
        prisma.studentDetails.findMany({
          where,
          include: includeRelations,
          skip,
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.studentDetails.count({ where })
      ]);

      res.json({
        success: true,
        data: {
          students: students.map(student => ({
            id: student.id,
            firstName: student.firstName,
            middleName: student.middleName,
            lastName: student.lastName,
            registrationNo: student.registrationNo,
            email: student.email,
            phone: student.phone,
            photoPath: student.photoPath,
            program: student.program ? {
              id: student.program.id,
              name: student.program.programName,
              department: {
                id: student.program.department.id,
                name: student.program.department.departmentName,
                faculty: {
                  id: student.program.department.faculty.id,
                  name: student.program.department.faculty.facultyName
                }
              }
            } : null,
            createdAt: student.createdAt
          })),
          pagination: {
            total,
            page: Number(page),
            limit: Number(limit),
            totalPages: Math.ceil(total / Number(limit))
          }
        }
      });
    } catch (error: any) {
      console.error('Error fetching approved students:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch approved students' });
    }
  }

  /**
   * Get a student's details for viewing
   */
  async getStudentById(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;

      // Allow users who can either edit student data or approve student data
      const canView = this.hasPermission(user, 'student_data_entry_edit') || this.hasPermission(user, 'approve_student_data');
      if (!canView) {
        return res.status(403).json({ success: false, error: 'You do not have permission to view student details' });
      }

      const student = await prisma.studentDetails.findUnique({
        where: { id },
        include: {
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
              id: true,
              uid: true,
              email: true
            }
          }
        }
      });

      if (!student) {
        return res.status(404).json({ success: false, error: 'Student not found' });
      }

      res.json({
        success: true,
        data: {
          id: student.id,
          firstName: student.firstName,
          middleName: student.middleName,
          lastName: student.lastName,
          registrationNo: student.registrationNo,
          email: student.email,
          phone: student.phone,
          address: student.address,
          bloodGroup: student.bloodGroup,
          dataEntryStatus: student.dataEntryStatus,
          isActive: student.isActive,
          batchStartDate: student.batchStartDate,
          expiryDate: student.expiryDate,
          programId: student.programId,
          program: student.program ? {
            id: student.program.id,
            name: student.program.programName,
            departmentId: student.program.departmentId,
            department: {
              id: student.program.department.id,
              name: student.program.department.departmentName,
              facultyId: student.program.department.facultyId,
              faculty: {
                id: student.program.department.faculty.id,
                name: student.program.department.faculty.facultyName
              }
            }
          } : null,
          createdAt: student.createdAt,
          updatedAt: student.updatedAt,
          approvalComments: student.approvalComments || null,
          dataApprovedBy: student.dataApprovedBy ? { 
            id: student.dataApprovedBy.id, 
            uid: student.dataApprovedBy.uid, 
            email: student.dataApprovedBy.email 
          } : null
        }
      });
    } catch (error: any) {
      console.error('Error fetching student details:', error);
      res.status(500).json({ success: false, error: 'Failed to fetch student details' });
    }
  }

  /**
   * Upload photo for a student
   */
  async uploadPhoto(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id } = req.params;
      
      // Check if user has permission to upload photos (allow superadmin)
      if (user.role !== 'superadmin' && !this.hasPermission(user, 'photo_capture') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to upload student photos'
        });
      }

      if (!(req as any).file) {
        return res.status(400).json({
          success: false,
          error: 'No photo file uploaded'
        });
      }

      // Check if student exists and is approved
      const student = await prisma.studentDetails.findUnique({
        where: { id }
      });

      if (!student) {
        // Delete uploaded file if student not found
        fs.unlinkSync((req as any).file.path);
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      // Allow photo upload regardless of approval status
      // Photo can be uploaded for any student

      // If student already has a photo, delete the old file
      if (student.photoPath) {
        const oldPhotoPath = path.join(process.cwd(), student.photoPath);
        if (fs.existsSync(oldPhotoPath)) {
          fs.unlinkSync(oldPhotoPath);
        }
      }

      // Update student with new photo path
      const photoPath = `uploads/student-photos/${(req as any).file.filename}`;
      const updatedStudent = await prisma.studentDetails.update({
        where: { id },
        data: {
          photoPath,
          photoCapturedAt: new Date(),
          photoCapturedBy: user.id,
          cardPrintAllowed: true, // Automatically enable card printing when photo is uploaded
          updatedAt: new Date()
        },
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
      });

      // Automatically activate user login account after successful photo upload
      console.log(`📋 Checking user activation for student ${student.registrationNo || student.firstName}`);
      console.log(`🔍 Student userLoginId: ${student.userLoginId}`);
      
      if (student.userLoginId) {
        try {
          const userBefore = await prisma.userLogin.findUnique({
            where: { id: student.userLoginId },
            select: { status: true, uid: true }
          });
          console.log(`📊 User status before update: ${userBefore?.status} (UID: ${userBefore?.uid})`);
          
          await prisma.userLogin.update({
            where: { id: student.userLoginId },
            data: {
              status: 'active',
              updatedAt: new Date()
            }
          });
          
          const userAfter = await prisma.userLogin.findUnique({
            where: { id: student.userLoginId },
            select: { status: true, uid: true }
          });
          console.log(`📊 User status after update: ${userAfter?.status} (UID: ${userAfter?.uid})`);
          console.log(`🔓 User account automatically activated for student ${student.registrationNo || student.firstName} after photo upload`);
        } catch (updateError) {
          console.error(`❌ Error updating user status:`, updateError);
        }
      } else {
        console.log(`⚠️  Student ${student.registrationNo || student.firstName} has no associated user login account - creating one...`);
        
        try {
          // Create user login account for existing student
          const bcrypt = require('bcryptjs');
          const hashedPassword = await bcrypt.hash(student.phone || 'student123', 10);
          
          const newUserLogin = await prisma.userLogin.create({
            data: {
              uid: student.studentId,
              email: student.email,
              phone: student.phone,
              passwordHash: hashedPassword,
              role: 'student',
              status: 'active' // Activate immediately since photo is being uploaded
            }
          });

          // Link the student to the new user login account
          await prisma.studentDetails.update({
            where: { id: student.id },
            data: { userLoginId: newUserLogin.id }
          });

          console.log(`🆕 Created and activated new user login account for student ${student.registrationNo || student.firstName}`);
          console.log(`📝 Login credentials - UID: ${student.studentId}, Password: ${student.phone || 'student123'}`);
        } catch (createError) {
          console.error(`❌ Error creating user login account:`, createError);
        }
      }

      // Create or ensure a card record exists for this student when photo is uploaded
      console.log(`🎫 Creating/ensuring card record for student ${student.registrationNo || student.firstName}`);
      try {
        const existingCard = await prisma.card.findFirst({
          where: { studentId: student.id },
          orderBy: { createdAt: 'desc' }
        });

        if (!existingCard) {
          // Create a new card with isPrinted=false
          const newCard = await prisma.card.create({
            data: {
              cardHolderType: 'student',
              studentId: student.id,
              isPrinted: false,
              status: 'active'
            }
          });
          console.log(`✅ Created new card for student: ${newCard.id.substring(0, 8)}... (isPrinted=false)`);
        } else {
          console.log(`✅ Card already exists for student: ${existingCard.id.substring(0, 8)}... (isPrinted=${existingCard.isPrinted})`);
        }
      } catch (cardError) {
        console.error(`❌ Error creating card record:`, cardError);
      }

      // Audit log: Photo upload
      await auditUpload(
        req,
        'student',
        id,
        {
          photoPath: updatedStudent.photoPath,
          photoCapturedAt: updatedStudent.photoCapturedAt,
          cardPrintAllowed: true,
        },
        { 
          studentId: student.studentId,
          registrationNo: student.registrationNo,
        }
      );

      res.json({
        success: true,
        message: 'Photo uploaded successfully',
        data: {
          id: updatedStudent.id,
          firstName: updatedStudent.firstName,
          middleName: updatedStudent.middleName,
          lastName: updatedStudent.lastName,
          registrationNo: updatedStudent.registrationNo,
          photoPath: updatedStudent.photoPath,
          program: updatedStudent.program ? {
            id: updatedStudent.program.id,
            name: updatedStudent.program.programName,
            department: {
              id: updatedStudent.program.department.id,
              name: updatedStudent.program.department.departmentName,
              faculty: {
                id: updatedStudent.program.department.faculty.id,
                name: updatedStudent.program.department.faculty.facultyName
              }
            }
          } : null
        }
      });
    } catch (error: any) {
      // Delete uploaded file if there was an error
      if ((req as any).file && fs.existsSync((req as any).file.path)) {
        fs.unlinkSync((req as any).file.path);
      }
      
      console.error('Error uploading student photo:', error);
      res.status(500).json({ success: false, error: 'Failed to upload photo' });
    }
  }

  /**
   * Issue card to student
   */
  async issueCard(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id: studentId } = req.params;

      console.log('POST /api/students/:id/issue-card - Student ID:', studentId);
      console.log('User:', user);

      // Check if user has permission
      if (!this.hasPermission(user, 'card_printing') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to issue cards'
        });
      }

      // Find the student
      const student = await prisma.studentDetails.findUnique({
        where: { id: studentId },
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
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          error: 'Student not found'
        });
      }

      // Find the student's card
      const card = await prisma.card.findFirst({
        where: {
          studentId: studentId,
          cardHolderType: 'student'
        }
      });

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found for this student'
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

      // Audit log: Card issued using centralized service
      await auditCardOperation(
        req,
        'issue',
        card.id,
        { issuedAt: null, issuedById: null },
        { issuedAt: updatedCard.issuedAt, issuedById: user.id },
        {
          studentId: studentId,
          studentName: student.displayName || `${student.firstName} ${student.lastName}`,
        }
      );

      console.log(`✅ Card issued to student: ${student.displayName} by user: ${user.uid}`);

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
   * Reprint card for student (set isPrinted=false so it returns to printing queue)
   */
  async reprintCard(req: Request, res: Response) {
    try {
      const user = (req as any).user;
      const { id: studentId } = req.params;

      if (!this.hasPermission(user, 'card_printing') && !this.hasPermission(user, 'student_data_entry_edit')) {
        return res.status(403).json({
          success: false,
          error: 'You do not have permission to reprint cards'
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

      const card = await prisma.card.findFirst({
        where: {
          studentId,
          cardHolderType: 'student'
        }
      });

      if (!card) {
        return res.status(404).json({
          success: false,
          error: 'Card not found for this student'
        });
      }

      const updatedCard = await prisma.card.update({
        where: { id: card.id },
        data: {
          isPrinted: false
        }
      });

      await auditCardOperation(
        req,
        'reissue',
        card.id,
        { isPrinted: card.isPrinted },
        { isPrinted: updatedCard.isPrinted },
        {
          studentId,
          studentName: student.displayName || `${student.firstName} ${student.lastName}`,
          reason: 'manual_reprint'
        }
      ).catch((err) => console.error('[Audit] Failed to log student card reprint:', err));

      return res.json({
        success: true,
        message: 'Card moved back to printing queue',
        data: {
          cardId: updatedCard.id,
          isPrinted: updatedCard.isPrinted
        }
      });
    } catch (error: any) {
      console.error('Error reprinting card:', error);
      return res.status(500).json({ success: false, error: 'Failed to reprint card' });
    }
  }
}