const express = require('express');
const { successResponse } = require('../utils/response');

const router = express.Router();

/**
 * @swagger
 * /health:
 *   get:
 *     summary: Health check
 *     tags: [System]
 *     security: []
 *     responses:
 *       200:
 *         description: Service is up
 */
router.get('/health', (req, res) => {
  return res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
});

/**
 * @swagger
 * /api/evaluation:
 *   get:
 *     summary: Evaluation endpoint with candidate info
 *     tags: [System]
 *     security: []
 *     responses:
 *       200:
 *         description: Candidate evaluation info
 */
router.get('/api/evaluation', (req, res) => {
  return successResponse(res, {
    candidateName: process.env.CANDIDATE_NAME || 'Your Name',
    email: process.env.CANDIDATE_EMAIL || 'you@example.com',
    repositoryUrl: process.env.REPO_URL || 'https://github.com/yourname/hintro-meeting-intelligence',
    deployedUrl: process.env.DEPLOYED_URL || 'https://your-app.onrender.com',
    externalIntegration: 'Discord Webhook',
    features: [
      'JWT Authentication',
      'Meeting Management with Pagination',
      'AI Meeting Analysis (Groq LLaMA3)',
      'Grounded Citations from Transcript',
      'Hallucination Prevention',
      'Action Item Management',
      'Overdue Detection',
      'Scheduled Reminder Job (node-cron)',
      'Discord Webhook Integration',
      'Structured Logging with Trace IDs',
      'Input Validation',
      'Global Error Handling',
      'Swagger/OpenAPI Documentation',
      'Unified API Response Format',
    ],
  });
});

module.exports = router;
