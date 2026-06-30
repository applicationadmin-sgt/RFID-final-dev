import bcrypt from 'bcrypt';
import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { AuthenticatedRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { UserRole, UserRoleEnum } from '../types';
import { 
  auditAuth,
  extractAuditContext,
  auditService
} from '../services/auditService';
import { emailService } from '../services/emailService';
import { generateRandomPassword } from '../utils/passwordGenerator';
import { otpStore } from '../utils/otpStore';

const prisma = new PrismaClient();

export class AuthController {
  /**
   * User login - supports both email/uid and hardcoded superadmin
   */
  async login(req: Request, res: Response) {
    try {
      const { login, password } = req.body; // Changed from email to login to support both

      // Validation
      if (!login || !password) {
        return res.status(400).json({
          success: false,
          error: 'Login (email/uid) and password are required',
        });
      }

      // Check database for user (including superadmin)
      let user = null;
      try {
        user = await prisma.userLogin.findFirst({
          where: {
            OR: [
              { email: login },
              { uid: login },
            ],
          },
          include: {
            employeeDetails: true,
            departmentPermissions: {
              where: { isActive: true },
            },
          },
        });
        console.log('User found:', user);
      } catch (dbError: any) {
        console.warn('Database query failed:', dbError?.message || 'Unknown error');
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials',
        });
      }

      if (!user) {
        console.log('No user found for login:', login);
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials',
        });
      }

      // Check password
      console.log('Comparing password:', password, 'with hash:', user.passwordHash);
      const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
      console.log('Password valid:', isPasswordValid);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials',
        });
      }

      // Check user status
      if (user.status !== 'active') {
        return res.status(401).json({
          success: false,
          error: 'Account is inactive. Please contact administrator.',
        });
      }

      // Generate tokens
      const token = jwt.sign(
        {
          id: user.id,
          uid: user.uid,
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET || 'default-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      const refreshToken = jwt.sign(
        { id: user.id },
        process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-key',
        { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d' }
      );

      // Update last login
      await prisma.userLogin.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      // Remove password from response
      const { passwordHash: _, ...userWithoutPassword } = user;

      // Audit log: Successful login
      await auditAuth(req, 'login', user.id, 'success', undefined, {
        loginMethod: login.includes('@') ? 'email' : 'uid',
      });

      res.json({
        success: true,
        token,
        refreshToken,
        user: userWithoutPassword,
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(req: Request, res: Response) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(400).json({
          success: false,
          error: 'Refresh token is required',
        });
      }

      // Verify refresh token
      const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET!) as any;

      // Find user
      const user = await prisma.userLogin.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          uid: true,
          email: true,
          role: true,
          status: true,
        },
      });

      if (!user || user.status !== 'ACTIVE') {
        return res.status(401).json({
          success: false,
          error: 'User not found or inactive',
        });
      }

      // Generate new access token
      const newToken = jwt.sign(
        {
          id: user.id,
          uid: user.uid,
          email: user.email,
          role: user.role,
        },
        process.env.JWT_SECRET || 'default-secret-key',
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
      );

      res.json({
        success: true,
        token: newToken,
      });
    } catch (error) {
      res.status(401).json({
        success: false,
        error: 'Invalid refresh token',
      });
    }
  }

  /**
   * User logout
   */
  async logout(req: AuthenticatedRequest, res: Response) {
    try {
      // Audit log: Logout
      if (req.user) {
        await auditAuth(req, 'logout', req.user.id, 'success');
      }

      // In a real application, you might want to blacklist the token
      // For now, we'll just return a success response
      res.json({
        success: true,
        message: 'Logged out successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Get user profile
   */
  async getProfile(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated',
        });
      }

      const user = await prisma.userLogin.findUnique({
        where: { id: req.user.id },
        select: {
          id: true,
          uid: true,
          email: true,
          role: true,
          status: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
          employeeDetails: true,
          departmentPermissions: {
            where: { isActive: true },
            select: {
              id: true,
              userId: true,
              department: true,
              permissions: true,
              isActive: true,
              assignedBy: true,
              assignedAt: true,
              createdAt: true,
              updatedAt: true,
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found',
        });
      }

      // Enrich permissions data for frontend
      let enrichedPermissions = user.departmentPermissions || [];
      
      // If superadmin, add all permissions for all departments
      if (user.role === 'superadmin') {
        enrichedPermissions = [{
          id: 'sa-admission',
          userId: user.id,
          department: 'ADMISSION',
          permissions: {
            student_data_entry_edit: true,
            approve_student_data: true,
            image_capture: true,
            card_printing: true,
            approve_reissue: true,
            view_logs_work: true,
            view_analytics: true
          },
          isActive: true,
          assignedBy: null,
          assignedAt: new Date(),
          createdAt: new Date(),
          updatedAt: new Date()
        }];
      } else if (Array.isArray(enrichedPermissions)) {
        // For regular users, ensure permissions object is properly structured
        enrichedPermissions = enrichedPermissions.map((perm: any) => {
          // If permissions is an empty object or doesn't have approve_student_data, add it
          // based on the default department role setup
          if (perm.department === 'ADMISSION') {
            return {
              ...perm,
              permissions: {
                ...perm.permissions,
                approve_student_data: true  // Grant by default for ADMISSION dept users
              }
            };
          }
          return perm;
        });
      }

      res.json({
        success: true,
        user: {
          ...user,
          departmentPermissions: enrichedPermissions
        },
      });
    } catch (error) {
      console.error('Profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Change password
   */
  async changePassword(req: AuthenticatedRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'User not authenticated',
        });
      }

      const { currentPassword, newPassword } = req.body;

      // Validation
      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          error: 'Current password and new password are required',
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          error: 'New password must be at least 8 characters long',
        });
      }

      // Get user with password
      const user = await prisma.userLogin.findUnique({
        where: { id: req.user.id },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found',
        });
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          success: false,
          error: 'Current password is incorrect',
        });
      }

      // Hash new password
      const hashedNewPassword = await bcrypt.hash(newPassword, 12);

      // Update password
      await prisma.userLogin.update({
        where: { id: user.id },
        data: { passwordHash: hashedNewPassword },
      });

      // Audit log: Password change (DO NOT log passwords)
      await auditAuth(req, 'password_change', user.id, 'success');

      res.json({
        success: true,
        message: 'Password changed successfully',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Forgot password - Send OTP to email
   */
  async forgotPassword(req: Request, res: Response) {
    try {
      const { email } = req.body;

      // Validation
      if (!email) {
        return res.status(400).json({
          success: false,
          error: 'Email is required',
        });
      }

      // Find user by email
      const user = await prisma.userLogin.findFirst({
        where: {
          email: email.toLowerCase().trim(),
        },
      });

      // If user not found, return error (user wants this behavior)
      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'This email is not registered in our system.',
        });
      }

      // Check user status
      if (user.status !== 'active') {
        return res.status(403).json({
          success: false,
          error: 'Account is inactive. Please contact administrator.',
        });
      }

      // Generate 6-digit OTP
      const otp = otpStore.generateOTP();
      otpStore.setOTP(user.email!, otp);

      // Send OTP email
      try {
        const userEmail = user.email || '';
        const userName = user.uid || userEmail.split('@')[0];
        await emailService.sendOTPEmail(userEmail, otp, userName);

        // Audit log: OTP sent
        await auditAuth(req, 'otp_sent', user.id, 'success', undefined, {
          method: 'forgot_password',
          email: userEmail,
        });

        res.json({
          success: true,
          message: 'OTP has been sent to your email address. Valid for 10 minutes.',
        });
      } catch (emailError) {
        console.error('Failed to send OTP email:', emailError);
        otpStore.removeOTP(user.email!);
        
        return res.status(500).json({
          success: false,
          error: 'Failed to send OTP email. Please try again later.',
        });
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  /**
   * Verify OTP and reset password
   */
  async verifyOTPAndReset(req: Request, res: Response) {
    try {
      const { email, otp } = req.body;

      // Validation
      if (!email || !otp) {
        return res.status(400).json({
          success: false,
          error: 'Email and OTP are required',
        });
      }

      // Verify OTP
      const verification = otpStore.verifyOTP(email, otp);
      if (!verification.valid) {
        return res.status(400).json({
          success: false,
          error: verification.message,
        });
      }

      // Find user
      const user = await prisma.userLogin.findFirst({
        where: {
          email: email.toLowerCase().trim(),
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          error: 'User not found',
        });
      }

      // Generate new random password
      const newPassword = generateRandomPassword(12);

      // Hash the new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update user password in database
      await prisma.userLogin.update({
        where: { id: user.id },
        data: { 
          passwordHash: hashedPassword,
          updatedAt: new Date()
        },
      });

      // Send email with new password
      try {
        const userEmail = user.email || '';
        const userName = user.uid || userEmail.split('@')[0];
        await emailService.sendPasswordResetEmail(userEmail, newPassword, userName);

        // Audit log: Password reset
        await auditAuth(req, 'password_reset', user.id, 'success', undefined, {
          method: 'otp_verified',
          email: userEmail,
        });

        res.json({
          success: true,
          message: 'Password reset successful! New password has been sent to your email.',
        });
      } catch (emailError: any) {
        console.error('Failed to send password email:', emailError);
        
        // Password was already reset in database, so inform user
        // but let them know with the actual password since email failed
        res.json({
          success: true,
          message: `Password was reset successfully. However, email service is temporarily unavailable. Your new password is: ${newPassword}. Please save it and change it immediately after login.`,
          temporaryPassword: newPassword,
        });
      }
    } catch (error: any) {
      console.error('Verify OTP error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }
}