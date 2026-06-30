import express from 'express';
import { authenticate, authorize } from '../middlewares/auth';
import { UserRole } from '../types';
import { UserController } from '../controllers/userController';

const router = express.Router();
const userController = new UserController();

// Create new user (superadmin only)
router.post('/create', authenticate, authorize(UserRole.SUPER_ADMIN), userController.createUser.bind(userController));

// Generate UID (superadmin only)
router.post('/generate-uid', authenticate, authorize(UserRole.SUPER_ADMIN), userController.generateUID.bind(userController));

// Check phone uniqueness (superadmin only)
router.get('/check-phone', authenticate, authorize(UserRole.SUPER_ADMIN), userController.checkPhoneUniqueness.bind(userController));

// Alternative UID generation with database (commented out for now)
/*
router.post('/generate-uid-db', authenticate, authorize(UserRole.SUPER_ADMIN), async (req, res) => {
  try {
    console.log('UID generation request received');
    
    // Get the base start number from environment (no prefix, just numbers)
    const baseStart = process.env.UID_BASE_START || '00000';
    console.log('Base start:', baseStart);
    
    // Find the highest existing UID (all UIDs, no prefix filtering)
    console.log('Querying existing users...');
    const existingUsers = await prisma.userLogin.findMany({
      select: {
        uid: true
      }
    });

    console.log('Found existing users:', existingUsers.length);

    let nextNumber = parseInt(baseStart);

    if (existingUsers.length > 0) {
      // Find the highest numeric UID
      let highestNumber = parseInt(baseStart) - 1;
      
      for (const user of existingUsers) {
        const numericUid = parseInt(user.uid);
        if (!isNaN(numericUid) && numericUid > highestNumber) {
          highestNumber = numericUid;
        }
      }
      
      nextNumber = highestNumber + 1;
    }

    console.log('Next number will be:', nextNumber);

    // Format the number with leading zeros to match base start length
    const formattedNumber = nextNumber.toString().padStart(baseStart.length, '0');
    const generatedUid = formattedNumber;

    console.log('Generated UID:', generatedUid);

    // Verify this UID doesn't exist (collision check)
    const uidExists = await prisma.userLogin.findUnique({
      where: { uid: generatedUid }
    });

    console.log('UID exists check:', !!uidExists);

    if (uidExists) {
      // If collision, increment and try again
      const retryNumber = (nextNumber + 1).toString().padStart(baseStart.length, '0');
      console.log('Collision detected, using retry UID:', retryNumber);
      
      res.json({
        success: true,
        uid: retryNumber
      });
    } else {
      res.json({
        success: true,
        uid: generatedUid
      });
    }

  } catch (error: any) {
    console.error('UID generation error details:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      error: 'Failed to generate UID',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});
*/

// Get user roles (for dropdown)
router.get('/roles', authenticate, userController.getRoles.bind(userController));

// Get departments (for dropdown)
router.get('/departments', authenticate, userController.getDepartments.bind(userController));

// List all users (superadmin only)
router.get('/list', authenticate, authorize(UserRole.SUPER_ADMIN), userController.listUsers.bind(userController));

// Update user status (superadmin only)
router.put('/:userId/status', authenticate, authorize(UserRole.SUPER_ADMIN), userController.updateUserStatus.bind(userController));

// Update user role (superadmin only)
router.put('/:userId/role', authenticate, authorize(UserRole.SUPER_ADMIN), userController.updateUserRole.bind(userController));

// Reset user password (superadmin only)
router.post('/:userId/reset-password', authenticate, authorize(UserRole.SUPER_ADMIN), userController.resetUserPassword.bind(userController));

// Delete user (superadmin only)
router.delete('/:userId', authenticate, authorize(UserRole.SUPER_ADMIN), userController.deleteUser.bind(userController));

export default router;