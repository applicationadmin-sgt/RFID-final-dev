import nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';

export class EmailService {
  private transporter: Transporter;

  constructor() {
    // Initialize SMTP transporter
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'mail.sgtuniversity.org',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false // Allow self-signed certificates
      }
    });

    // Verify SMTP connection
    this.verifyConnection();
  }

  private async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log('✅ SMTP server connection established');
    } catch (error) {
      console.warn('⚠️ SMTP server connection failed:', error);
    }
  }

  /**
   * Send OTP email
   */
  async sendOTPEmail(to: string, otp: string, userName: string): Promise<void> {
    try {
      const mailOptions = {
        from: {
          name: process.env.SMTP_FROM_NAME || 'SGT University RFID System',
          address: process.env.SMTP_FROM_EMAIL || 'auto.response@sgtuniversity.org'
        },
        to,
        subject: 'Password Reset OTP - SGT University RFID System',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #011f4b 0%, #005b96 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 10px 10px; }
              .otp-box { background: white; border: 2px solid #005b96; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center; }
              .otp { font-size: 36px; font-weight: bold; color: #011f4b; letter-spacing: 8px; font-family: monospace; }
              .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔐 Password Reset OTP</h1>
                <p>SGT University RFID Management System</p>
              </div>
              <div class="content">
                <p>Hello <strong>${userName}</strong>,</p>
                
                <p>You have requested to reset your password. Please use the following One-Time Password (OTP) to verify your identity:</p>
                
                <div class="otp-box">
                  <p style="margin: 0; color: #666; font-size: 14px;">Your OTP Code</p>
                  <div class="otp">${otp}</div>
                </div>
                
                <div class="warning">
                  <strong>⚠️ Important:</strong>
                  <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                    <li>This OTP is valid for <strong>10 minutes</strong></li>
                    <li>Do not share this OTP with anyone</li>
                    <li>You have 3 attempts to enter the correct OTP</li>
                    <li>If you didn't request this, please ignore this email</li>
                  </ul>
                </div>
                
                <p style="margin-top: 30px;">After entering the OTP, you will receive a new password via email.</p>
                
                <div class="footer">
                  <p>This is an automated email. Please do not reply to this message.</p>
                  <p>© 2025 SGT University. All rights reserved.</p>
                </div>
              </div>
            </div>
          </body>
          </html>
        `,
        text: `
Hello ${userName},

You have requested to reset your password.

Your OTP Code: ${otp}

IMPORTANT:
- This OTP is valid for 10 minutes
- Do not share this OTP with anyone
- You have 3 attempts to enter the correct OTP
- If you didn't request this, please ignore this email

After entering the OTP, you will receive a new password via email.

This is an automated email from SGT University RFID Management System.

© 2025 SGT University. All rights reserved.
        `,
      };

      await this.transporter.sendMail(mailOptions);
      console.log('✅ OTP email sent to:', to);
    } catch (error: any) {
      console.error('Failed to send OTP email:', error);
      console.error('SMTP Error Details:', error.message);
      throw new Error('Failed to send OTP email');
    }
  }

  /**
   * Send email with new password
   */
  async sendPasswordResetEmail(to: string, newPassword: string, userName: string): Promise<void> {
    try {
      const mailOptions = {
        from: {
          name: process.env.SMTP_FROM_NAME || 'SGT University RFID System',
          address: process.env.SMTP_FROM_EMAIL || 'auto.response@sgtuniversity.org'
        },
        to,
        subject: 'Password Reset - SGT University RFID System',
        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #011f4b 0%, #005b96 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9f9f9; padding: 30px; border: 1px solid #ddd; border-radius: 0 0 10px 10px; }
              .password-box { background: white; border: 2px solid #005b96; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center; }
              .password { font-size: 24px; font-weight: bold; color: #011f4b; letter-spacing: 2px; }
              .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
              .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🔐 Password Reset</h1>
                <p>SGT University RFID Management System</p>
              </div>
              <div class="content">
                <p>Hello <strong>${userName}</strong>,</p>
                
                <p>Your password has been reset successfully. Here is your new temporary password:</p>
                
                <div class="password-box">
                  <p style="margin: 0; color: #666; font-size: 14px;">Your New Password</p>
                  <div class="password">${newPassword}</div>
                </div>
                
                <div class="warning">
                  <strong>⚠️ Important Security Notice:</strong>
                  <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                    <li>Please change this password immediately after logging in</li>
                    <li>Do not share this password with anyone</li>
                    <li>This is a system-generated password for one-time use</li>
                  </ul>
                </div>
                
                <p><strong>How to change your password:</strong></p>
                <ol>
                  <li>Login using the temporary password above</li>
                  <li>Go to your Profile settings</li>
                  <li>Click on "Change Password"</li>
                  <li>Enter a strong, unique password</li>
                </ol>
                
                <p style="margin-top: 30px;">If you did not request a password reset, please contact the system administrator immediately.</p>
                
                <div class="footer">
                  <p>This is an automated email. Please do not reply to this message.</p>
                  <p>© 2025 SGT University. All rights reserved.</p>
                </div>
              </div>
            </div>
          </body>
          </html>
        `,
        text: `
Hello ${userName},

Your password has been reset successfully.

Your New Password: ${newPassword}

IMPORTANT SECURITY NOTICE:
- Please change this password immediately after logging in
- Do not share this password with anyone
- This is a system-generated password for one-time use

How to change your password:
1. Login using the temporary password above
2. Go to your Profile settings
3. Click on "Change Password"
4. Enter a strong, unique password

If you did not request a password reset, please contact the system administrator immediately.

This is an automated email from SGT University RFID Management System.

© 2025 SGT University. All rights reserved.
        `,
      };

      await this.transporter.sendMail(mailOptions);
      console.log('✅ Password reset email sent to:', to);
    } catch (error: any) {
      console.error('Failed to send email:', error);
      console.error('SMTP Error Details:', error.message);
      throw new Error('Failed to send password reset email');
    }
  }

}

export const emailService = new EmailService();
