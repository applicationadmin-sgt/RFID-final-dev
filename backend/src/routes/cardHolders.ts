import express from 'express';

const router = express.Router();

// Placeholder routes - will be implemented based on specific requirements

router.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Card holders endpoint',
  });
});

export default router;