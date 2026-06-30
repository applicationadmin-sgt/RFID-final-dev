import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Generate next UID - simplified for now
 */
export async function generateNextUID(): Promise<string> {
  try {
    // Generate a simple UID based on timestamp and random number
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${timestamp}${random}`.toUpperCase();
  } catch (error) {
    console.error('Error generating UID:', error);
    // Fallback to simple timestamp-based UID
    return Date.now().toString();
  }
}

/**
 * Generate random password
 */
export function generateRandomPassword(length: number = 12): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%^&*';
  let password = '';
  
  // Ensure at least one character from each type
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  const special = '@#$%^&*';
  
  password += uppercase[Math.floor(Math.random() * uppercase.length)];
  password += lowercase[Math.floor(Math.random() * lowercase.length)];
  password += numbers[Math.floor(Math.random() * numbers.length)];
  password += special[Math.floor(Math.random() * special.length)];
  
  // Fill the rest
  for (let i = 4; i < length; i++) {
    password += charset[Math.floor(Math.random() * charset.length)];
  }
  
  // Shuffle the password
  return password.split('').sort(() => Math.random() - 0.5).join('');
}

/**
 * Generate unique card number
 */
export function generateCardNumber(type: 'STUDENT' | 'FACULTY' | 'STAFF'): string {
  const prefix = {
    STUDENT: 'STU',
    FACULTY: 'FAC',
    STAFF: 'STF',
  }[type];
  
  const year = new Date().getFullYear().toString().slice(-2);
  const random = Math.floor(Math.random() * 100000).toString().padStart(5, '0');
  
  return `${prefix}${year}${random}`;
}

/**
 * Generate unique RFID
 */
export function generateRFID(): string {
  return crypto.randomBytes(8).toString('hex').toUpperCase();
}

/**
 * Simple base64 encoding for sensitive data (for development)
 * TODO: Replace with proper encryption in production
 */
export function encrypt(text: string): string {
  try {
    return Buffer.from(text, 'utf8').toString('base64');
  } catch (error) {
    console.error('Encryption error:', error);
    return text; // Fallback to plain text in case of error
  }
}

/**
 * Simple base64 decoding for sensitive data (for development)
 * TODO: Replace with proper decryption in production
 */
export function decrypt(encryptedText: string): string {
  try {
    return Buffer.from(encryptedText, 'base64').toString('utf8');
  } catch (error) {
    console.error('Decryption error:', error);
    return encryptedText; // Fallback to original text in case of error
  }
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone number format
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\+]?[0-9]{10,15}$/;
  return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
}

/**
 * Format phone number
 */
export function formatPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-\(\)]/g, '');
  if (cleaned.startsWith('+91')) {
    return cleaned;
  }
  if (cleaned.length === 10) {
    return `+91-${cleaned}`;
  }
  return cleaned;
}

/**
 * Get card color by type
 */
export function getCardColorByType(type: 'STUDENT' | 'FACULTY' | 'STAFF'): 'BLUE' | 'ORANGE' | 'PURPLE' {
  const colorMap = {
    STUDENT: 'BLUE' as const,
    FACULTY: 'ORANGE' as const,
    STAFF: 'PURPLE' as const,
  };
  return colorMap[type];
}

/**
 * Calculate card expiry date
 */
export function calculateCardExpiry(type: 'STUDENT' | 'FACULTY' | 'STAFF'): Date {
  const now = new Date();
  const expiryMap = {
    STUDENT: 4, // 4 years for students
    FACULTY: 5, // 5 years for faculty
    STAFF: 5,   // 5 years for staff
  };
  
  const yearsToAdd = expiryMap[type];
  return new Date(now.setFullYear(now.getFullYear() + yearsToAdd));
}

/**
 * Check if reissue reason requires payment
 */
export function isReissuePaid(reason: string): boolean {
  const paidReasons = ['BROKEN', 'LOST', 'INFO_UPDATE', 'VALIDITY_EXPIRED'];
  return paidReasons.includes(reason);
}

/**
 * Get reissue fee by reason
 */
export async function getReissueFee(reason: string): Promise<number> {
  const feeMap: { [key: string]: string } = {
    BROKEN: 'REISSUE_FEE_BROKEN',
    LOST: 'REISSUE_FEE_LOST',
    INFO_UPDATE: 'REISSUE_FEE_INFO_UPDATE',
    VALIDITY_EXPIRED: 'REISSUE_FEE_VALIDITY_EXPIRED',
  };
  
  const configKey = feeMap[reason];
  if (!configKey) return 0;
  
  // TODO: Add SystemConfig model to Prisma schema and uncomment
  // const config = await prisma.systemConfig.findUnique({
  //   where: { key: configKey },
  // });
  // return config ? parseFloat(config.value) : 0;
  
  // Temporary hardcoded reissue fees
  const defaultFees: { [key: string]: number } = {
    'REISSUE_FEE_LOST': 100,
    'REISSUE_FEE_DAMAGED': 50,
    'REISSUE_FEE_STOLEN': 100,
    'REISSUE_FEE_DEFECTIVE': 0,
    'REISSUE_FEE_OTHER': 50,
    'REISSUE_FEE_INFO_UPDATE': 25,
    'REISSUE_FEE_VALIDITY_EXPIRED': 100,
  };
  
  return defaultFees[configKey] || 0;
}

/**
 * Sanitize filename for file uploads
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/_+/g, '_')
    .toLowerCase();
}

/**
 * Generate file path for uploads
 */
export function generateFilePath(type: 'photos' | 'proofs' | 'cards', filename: string): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  
  const sanitizedFilename = sanitizeFilename(filename);
  const timestamp = Date.now();
  
  return `${type}/${year}/${month}/${day}/${timestamp}_${sanitizedFilename}`;
}