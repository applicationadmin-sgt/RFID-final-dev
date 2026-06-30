import { Router } from 'express'
import { authenticate } from '../middlewares/auth'
import { FacultyController } from '../controllers/facultyController'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()
const facultyController = new FacultyController()

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads', 'faculty-photos')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir)
  },
  filename: (req, file, cb) => {
    const facultyId = req.params.id
    const timestamp = Date.now()
    const ext = path.extname(file.originalname)
    cb(null, `faculty-${facultyId}-${timestamp}${ext}`)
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

// GET /api/faculty - List all faculties with pagination
router.get('/', authenticate, facultyController.listFaculties.bind(facultyController))

// GET /api/faculty/stats - Get faculty statistics
router.get('/stats', authenticate, facultyController.getStats.bind(facultyController))

// POST /api/faculty - Add new faculty (requires approval)
router.post('/', authenticate, facultyController.createFaculty.bind(facultyController))

// PUT /api/faculty/:id - Update existing faculty (requires approval)
router.put('/:id', authenticate, facultyController.updateFaculty.bind(facultyController))

// GET /api/faculty/search - Search faculty by employee ID
router.get('/search', authenticate, facultyController.searchFaculty.bind(facultyController))

// GET /api/faculty/pending-approval - Get faculty pending approval
router.get('/pending-approval', authenticate, facultyController.getPendingFaculty.bind(facultyController))

// POST /api/faculty/:id/approve - Approve faculty entry
router.post('/:id/approve', authenticate, facultyController.approveFaculty.bind(facultyController))

// POST /api/faculty/:id/reject - Reject faculty entry
router.post('/:id/reject', authenticate, facultyController.rejectFaculty.bind(facultyController))

// GET /api/faculty/approved - Get approved faculty ready for photo capture
router.get('/approved', authenticate, facultyController.getApprovedFaculty.bind(facultyController))

// POST /api/faculty/:id/photo - Upload photo for approved faculty
router.post('/:id/photo', authenticate, upload.single('photo'), facultyController.uploadPhoto.bind(facultyController))

// POST /api/faculty/:id/issue-card - Issue card to faculty (marks as issued by current user)
router.post('/:id/issue-card', authenticate, facultyController.issueCard.bind(facultyController))

// POST /api/faculty/:id/reprint-card - Set card isPrinted=false to send back to printing queue
router.post('/:id/reprint-card', authenticate, facultyController.reprintCard.bind(facultyController))

// GET /api/faculty/:id - Get a faculty's details for viewing
router.get('/:id', authenticate, facultyController.getFacultyById.bind(facultyController))

export default router
