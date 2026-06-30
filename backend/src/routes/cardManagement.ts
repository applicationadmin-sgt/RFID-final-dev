import express from 'express'
import { CardController } from '../controllers/cardController'
import { authenticate } from '../middlewares/auth'
import multer from 'multer'
import path from 'path'
import fs from 'fs'

const router = express.Router()

// Ensure uploads directories exist
const reissueProofsDir = path.join(process.cwd(), 'uploads', 'reissue-proofs')
const detailUpdatePhotosDir = path.join(process.cwd(), 'uploads', 'detail-update-photos')
if (!fs.existsSync(reissueProofsDir)) {
  fs.mkdirSync(reissueProofsDir, { recursive: true })
}
if (!fs.existsSync(detailUpdatePhotosDir)) {
  fs.mkdirSync(detailUpdatePhotosDir, { recursive: true })
}

// Configure multer for reissue proof uploads
const reissueProofStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, reissueProofsDir)
  },
  filename: (req, file, cb) => {
    const userId = (req as any).user.id
    const timestamp = Date.now()
    const ext = path.extname(file.originalname)
    cb(null, `proof-${userId}-${timestamp}${ext}`)
  }
})

const reissueProofUpload = multer({
  storage: reissueProofStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept image and PDF files
    if (file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf') {
      cb(null, true)
    } else {
      cb(new Error('Only image and PDF files are allowed'))
    }
  }
})

// Configure multer for detail update photo uploads
const detailUpdatePhotoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, detailUpdatePhotosDir)
  },
  filename: (req, file, cb) => {
    const userId = (req as any).user.id
    const timestamp = Date.now()
    const ext = path.extname(file.originalname)
    cb(null, `photo-${userId}-${timestamp}${ext}`)
  }
})

const detailUpdatePhotoUpload = multer({
  storage: detailUpdatePhotoStorage,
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

// Apply authentication middleware to all routes
router.use(authenticate)

// User routes (for card holders)
router.get('/my-card', CardController.getMyCard)
router.post('/reissue-request', reissueProofUpload.single('proofFile'), CardController.createReissueRequest)
router.post('/detail-update-request', detailUpdatePhotoUpload.single('newPhoto'), CardController.createDetailUpdateRequest)
router.get('/request-history', CardController.getRequestHistory)

// Approval routes (for department heads/admins)
router.get('/pending-requests', CardController.getPendingRequests)
router.get('/rejected-requests', CardController.getRejectedRequests)
router.post('/reissue-request/:requestId/approve', CardController.approveReissueRequest)
router.post('/reissue-request/:requestId/reject', CardController.rejectReissueRequest)
router.post('/reissue-request/:requestId/mark-printed', CardController.markReissuePrinted)
router.post('/detail-update-request/:requestId/approve', CardController.approveDetailUpdateRequest)
router.post('/detail-update-request/:requestId/reject', CardController.rejectDetailUpdateRequest)

export default router