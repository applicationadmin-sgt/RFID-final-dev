import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class PublicController {
  // Get student public profile by registration number
  static async getStudentProfile(req: Request, res: Response) {
    try {
      const { registrationNo } = req.params;

      const student = await prisma.studentDetails.findFirst({
        where: { registrationNo },
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
          registrationNo: true,
          phone: true,
          email: true,
          address: true,
          photo: true,
          photoPath: true,
          bloodGroup: true,
          program: {
            select: {
              programName: true,
              programCode: true,
              department: {
                select: {
                  departmentName: true,
                  departmentCode: true,
                  faculty: {
                    select: {
                      facultyName: true,
                      facultyCode: true
                    }
                  }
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

      return res.json({
        success: true,
        data: {
          type: 'student',
          name: `${student.firstName} ${student.middleName || ''} ${student.lastName || ''}`.trim(),
          registrationNo: student.registrationNo,
          phone: student.phone,
          email: student.email,
          address: student.address,
          photo: student.photoPath || student.photo,
          bloodGroup: student.bloodGroup,
          faculty: student.program?.department?.faculty?.facultyName,
          department: student.program?.department?.departmentName,
          program: student.program?.programName
        }
      });
    } catch (error) {
      console.error('Error fetching student profile:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch student profile'
      });
    }
  }

  // Get employee (faculty/staff) public profile by employee ID
  static async getEmployeeProfile(req: Request, res: Response) {
    try {
      const { empId } = req.params;

      const employee = await prisma.employeeDetails.findFirst({
        where: { empId },
        select: {
          firstName: true,
          lastName: true,
          empId: true,
          designation: true,
          address: true,
          photo: true,
          photoS3Key: true,
          bloodGroup: true,
          department: {
            select: {
              departmentName: true,
              departmentCode: true
            }
          },
          userLogin: {
            select: {
              phone: true,
              email: true
            }
          },
          hrTeachingStaffRoles: {
            select: {
              title: true
            }
          },
          hrNonTeachingStaffRoles: {
            select: {
              title: true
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
      });

      if (!employee) {
        return res.status(404).json({
          success: false,
          error: 'Employee not found'
        });
      }

      // Determine employee type
      const isFaculty = employee.hrTeachingStaffRoles && employee.hrTeachingStaffRoles.length > 0;
      const isStaff = employee.hrNonTeachingStaffRoles && employee.hrNonTeachingStaffRoles.length > 0;
      const teachingPhotoPath = (employee.hrTeachingStaffDetails?.[0]?.metadata as any)?.photoPath;
      const nonTeachingPhotoPath = (employee.hrNonTeachingStaffDetails?.[0]?.metadata as any)?.photoPath;

      return res.json({
        success: true,
        data: {
          type: isFaculty ? 'faculty' : isStaff ? 'staff' : 'employee',
          name: `${employee.firstName} ${employee.lastName || ''}`.trim(),
          empId: employee.empId,
          designation: employee.designation,
          address: employee.address,
          phone: employee.userLogin?.phone,
          email: employee.userLogin?.email,
          photo: employee.photoS3Key || teachingPhotoPath || nonTeachingPhotoPath || employee.photo,
          bloodGroup: employee.bloodGroup,
          department: employee.department?.departmentName
        }
      });
    } catch (error) {
      console.error('Error fetching employee profile:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch employee profile'
      });
    }
  }

  // Generic endpoint that tries to find student first, then employee
  static async getPublicProfile(req: Request, res: Response) {
    try {
      const { uid } = req.params;

      // Try to find as student first
      const student = await prisma.studentDetails.findFirst({
        where: { registrationNo: uid },
        select: {
          firstName: true,
          middleName: true,
          lastName: true,
          registrationNo: true,
          phone: true,
          email: true,
          address: true,
          photo: true,
          photoPath: true,
          bloodGroup: true,
          program: {
            select: {
              programName: true,
              programCode: true,
              department: {
                select: {
                  departmentName: true,
                  departmentCode: true,
                  faculty: {
                    select: {
                      facultyName: true,
                      facultyCode: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      if (student) {
        return res.json({
          success: true,
          data: {
            type: 'student',
            name: `${student.firstName} ${student.middleName || ''} ${student.lastName || ''}`.trim(),
            registrationNo: student.registrationNo,
            phone: student.phone,
            email: student.email,
            address: student.address,
            photo: student.photoPath || student.photo,
            bloodGroup: student.bloodGroup,
            faculty: student.program?.department?.faculty?.facultyName,
            department: student.program?.department?.departmentName,
            program: student.program?.programName
          }
        });
      }

      // Try to find as employee
      const employee = await prisma.employeeDetails.findFirst({
        where: { empId: uid },
        select: {
          firstName: true,
          lastName: true,
          empId: true,
          designation: true,
          address: true,
          photo: true,
          photoS3Key: true,
          bloodGroup: true,
          department: {
            select: {
              departmentName: true,
              departmentCode: true
            }
          },
          userLogin: {
            select: {
              phone: true,
              email: true
            }
          },
          hrTeachingStaffRoles: {
            select: {
              title: true
            }
          },
          hrNonTeachingStaffRoles: {
            select: {
              title: true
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
      });

      if (employee) {
        const isFaculty = employee.hrTeachingStaffRoles && employee.hrTeachingStaffRoles.length > 0;
        const isStaff = employee.hrNonTeachingStaffRoles && employee.hrNonTeachingStaffRoles.length > 0;
        const teachingPhotoPath = (employee.hrTeachingStaffDetails?.[0]?.metadata as any)?.photoPath;
        const nonTeachingPhotoPath = (employee.hrNonTeachingStaffDetails?.[0]?.metadata as any)?.photoPath;

        return res.json({
          success: true,
          data: {
            type: isFaculty ? 'faculty' : isStaff ? 'staff' : 'employee',
            name: `${employee.firstName} ${employee.lastName || ''}`.trim(),
            empId: employee.empId,
            designation: employee.designation,
            address: employee.address,
            phone: employee.userLogin?.phone,
            email: employee.userLogin?.email,
            photo: employee.photoS3Key || teachingPhotoPath || nonTeachingPhotoPath || employee.photo,
            bloodGroup: employee.bloodGroup,
            department: employee.department?.departmentName
          }
        });
      }

      return res.status(404).json({
        success: false,
        error: 'Profile not found'
      });
    } catch (error) {
      console.error('Error fetching public profile:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch profile'
      });
    }
  }
}
