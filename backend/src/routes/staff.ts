import { Router } from 'express'
import { authenticate } from '../middlewares/auth'
import { StaffController } from '../controllers/staffController'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()
const staffController = new StaffController()

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads', 'staff-photos')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir)
  },
  filename: (req, file, cb) => {
    const staffId = req.params.id
    const timestamp = Date.now()
    const ext = path.extname(file.originalname)
    cb(null, `staff-${staffId}-${timestamp}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true)
    } else {
      cb(new Error('Only image files are allowed'))
    }
  }
})

// GET /api/staff/stats - Get staff statistics (MUST come before /:id)
router.get('/stats', authenticate, staffController.getStats.bind(staffController))

// GET /api/staff/search - Search staff by employee ID (MUST come before /:id)
router.get('/search', authenticate, staffController.searchStaff.bind(staffController))

// GET /api/staff/pending-approval - Get staff pending approval (MUST come before /:id)
router.get('/pending-approval', authenticate, staffController.getPendingStaff.bind(staffController))

// GET /api/staff/approved - Get approved staff ready for photo capture (MUST come before /:id)
router.get('/approved', authenticate, staffController.getApprovedStaff.bind(staffController))

// GET /api/staff - List all staff with pagination
router.get('/', authenticate, staffController.listStaff.bind(staffController))

// POST /api/staff - Add new staff (requires approval)
router.post('/', authenticate, staffController.createStaff.bind(staffController))

// PUT /api/staff/:id - Update existing staff (requires approval)
router.put('/:id', authenticate, staffController.updateStaff.bind(staffController))

// POST /api/staff/:id/approve - Approve staff entry
router.post('/:id/approve', authenticate, staffController.approveStaff.bind(staffController))

// POST /api/staff/:id/reject - Reject staff entry
router.post('/:id/reject', authenticate, staffController.rejectStaff.bind(staffController))

// POST /api/staff/:id/photo - Upload photo for approved staff
router.post('/:id/photo', authenticate, upload.single('photo'), staffController.uploadPhoto.bind(staffController))

// POST /api/staff/:id/issue-card - Issue card to staff (marks as issued by current user)
router.post('/:id/issue-card', authenticate, staffController.issueCard.bind(staffController))

// POST /api/staff/:id/reprint-card - Set card isPrinted=false to send back to printing queue
router.post('/:id/reprint-card', authenticate, staffController.reprintCard.bind(staffController))

// GET /api/staff/:id - Get a staff's details for viewing (MUST be LAST)
router.get('/:id', authenticate, staffController.getStaffById.bind(staffController))

export default router
