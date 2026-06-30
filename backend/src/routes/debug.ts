import express from 'express'
import { authenticate } from '../middlewares/auth'

const router = express.Router()

// Debug endpoint to check authentication
router.get('/debug', authenticate, async (req, res) => {
  try {
    const user = (req as any).user
    res.json({
      success: true,
      message: 'Authentication working',
      user: {
        id: user.id,
        uid: user.uid,
        email: user.email,
        role: user.role
      },
      headers: {
        authorization: req.headers.authorization
      }
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Debug endpoint error',
      details: error
    })
  }
})

export default router