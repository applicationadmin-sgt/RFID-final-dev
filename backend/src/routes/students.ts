import { Router } from 'express'
import { authenticate } from '../middlewares/auth'
import { StudentController } from '../controllers/studentController'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = Router()
const studentController = new StudentController()

// Ensure uploads directory exists
const uploadsDir = path.join(process.cwd(), 'uploads', 'student-photos')
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true })
}

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir)
  },
  filename: (req, file, cb) => {
    const studentId = req.params.id
    const timestamp = Date.now()
    const ext = path.extname(file.originalname)
    cb(null, `student-${studentId}-${timestamp}${ext}`)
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



// POST /api/students - Add new student (requires approval)
router.post('/', authenticate, studentController.createStudent.bind(studentController))

// POST /api/students/bulk - Bulk add students (requires approval)
router.post('/bulk', authenticate, studentController.createBulkStudents.bind(studentController))

// PUT /api/students/:id - Update existing student (requires approval)
router.put('/:id', authenticate, studentController.updateStudent.bind(studentController))

// GET /api/students - Get all students with filtering and pagination
router.get('/', authenticate, studentController.getAllStudents.bind(studentController))

// GET /api/students/search - Search student by registration number
router.get('/search', authenticate, studentController.searchStudent.bind(studentController))

// GET /api/students/pending-approval - Get students pending approval
router.get('/pending-approval', authenticate, studentController.getPendingStudents.bind(studentController))

// POST /api/students/:id/approve - Approve student entry
router.post('/:id/approve', authenticate, studentController.approveStudent.bind(studentController))

// POST /api/students/:id/reject - Reject student entry
router.post('/:id/reject', authenticate, studentController.rejectStudent.bind(studentController))

// GET /api/students/approved - Get approved students ready for photo capture
router.get('/approved', authenticate, studentController.getApprovedStudents.bind(studentController))

// POST /api/students/:id/photo - Upload photo for approved student
router.post('/:id/photo', authenticate, upload.single('photo'), studentController.uploadPhoto.bind(studentController))

// POST /api/students/:id/issue-card - Issue card to student (marks as issued by current user)
router.post('/:id/issue-card', authenticate, studentController.issueCard.bind(studentController))

// POST /api/students/:id/reprint-card - Set card isPrinted=false to send back to printing queue
router.post('/:id/reprint-card', authenticate, studentController.reprintCard.bind(studentController))

// GET /api/students/:id - Get a student's details for viewing (allow approvers and data-entry editors)
router.get('/:id', authenticate, studentController.getStudentById.bind(studentController))

export default router