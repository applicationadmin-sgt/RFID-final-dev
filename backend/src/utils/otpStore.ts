/**
 * In-memory OTP storage with expiration
 * For production, consider using Redis or database
 */

interface OTPData {
  otp: string;
  email: string;
  expiresAt: Date;
  attempts: number;
}

class OTPStore {
  private store: Map<string, OTPData> = new Map();
  private readonly MAX_ATTEMPTS = 3;
  private readonly OTP_EXPIRY_MINUTES = 10;

  /**
   * Generate a 6-digit OTP
   */
  generateOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  /**
   * Store OTP for an email
   */
  setOTP(email: string, otp: string): void {
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + this.OTP_EXPIRY_MINUTES);

    this.store.set(email.toLowerCase(), {
      otp,
      email: email.toLowerCase(),
      expiresAt,
      attempts: 0,
    });
  }

  /**
   * Verify OTP for an email
   */
  verifyOTP(email: string, otp: string): { valid: boolean; message: string } {
    const key = email.toLowerCase();
    const data = this.store.get(key);

    if (!data) {
      return { valid: false, message: 'OTP not found or expired. Please request a new one.' };
    }

    // Check expiration
    if (new Date() > data.expiresAt) {
      this.store.delete(key);
      return { valid: false, message: 'OTP has expired. Please request a new one.' };
    }

    // Check attempts
    if (data.attempts >= this.MAX_ATTEMPTS) {
      this.store.delete(key);
      return { valid: false, message: 'Maximum attempts exceeded. Please request a new OTP.' };
    }

    // Increment attempts
    data.attempts++;

    // Verify OTP
    if (data.otp === otp) {
      this.store.delete(key); // Remove after successful verification
      return { valid: true, message: 'OTP verified successfully.' };
    }

    return { valid: false, message: `Invalid OTP. ${this.MAX_ATTEMPTS - data.attempts} attempts remaining.` };
  }

  /**
   * Remove OTP for an email
   */
  removeOTP(email: string): void {
    this.store.delete(email.toLowerCase());
  }

  /**
   * Clean up expired OTPs (run periodically)
   */
  cleanupExpired(): void {
    const now = new Date();
    for (const [key, data] of this.store.entries()) {
      if (now > data.expiresAt) {
        this.store.delete(key);
      }
    }
  }
}

export const otpStore = new OTPStore();

// Cleanup expired OTPs every 5 minutes
setInterval(() => {
  otpStore.cleanupExpired();
}, 5 * 60 * 1000);
