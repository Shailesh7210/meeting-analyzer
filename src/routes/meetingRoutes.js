const express = require('express');
const { body, query, param } = require('express-validator');
const {
  createMeeting,
  getMeeting,
  listMeetings,
  analyzeMeetingHandler,
} = require('../controllers/meetingController');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

// All meeting routes require authentication
router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Meetings
 *   description: Meeting management endpoints
 */

/**
 * @swagger
 * /api/meetings:
 *   post:
 *     summary: Create a new meeting
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, participants, meetingDate, transcript]
 *             properties:
 *               title:
 *                 type: string
 *                 example: Sprint Planning
 *               participants:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["alice@example.com", "bob@example.com"]
 *               meetingDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-05-20T10:00:00Z"
 *               transcript:
 *                 type: array
 *                 items:
 *                   type: object
 *                   required: [timestamp, speaker, text]
 *                   properties:
 *                     timestamp:
 *                       type: string
 *                       example: "00:10"
 *                     speaker:
 *                       type: string
 *                       example: John
 *                     text:
 *                       type: string
 *                       example: We should launch next Friday.
 *     responses:
 *       201:
 *         description: Meeting created
 *       401:
 *         description: Unauthorized
 *       422:
 *         description: Validation error
 */
router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Meeting title is required').isLength({ max: 200 }),
    body('participants')
      .isArray({ min: 1 }).withMessage('At least one participant is required'),
    body('participants.*')
      .isEmail().withMessage('All participants must be valid email addresses'),
    body('meetingDate')
      .notEmpty().withMessage('Meeting date is required')
      .isISO8601().withMessage('Meeting date must be a valid ISO 8601 date'),
    body('transcript')
      .isArray({ min: 1 }).withMessage('Transcript must have at least one segment'),
    body('transcript.*.timestamp')
      .notEmpty().withMessage('Each transcript segment must have a timestamp'),
    body('transcript.*.speaker')
      .trim().notEmpty().withMessage('Each transcript segment must have a speaker'),
    body('transcript.*.text')
      .trim().notEmpty().withMessage('Each transcript segment must have text'),
  ],
  validate,
  createMeeting
);

/**
 * @swagger
 * /api/meetings:
 *   get:
 *     summary: List all meetings with pagination
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: title
 *         schema:
 *           type: string
 *         description: Filter by title (partial match)
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter meetings from this date
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter meetings up to this date
 *     responses:
 *       200:
 *         description: Paginated list of meetings
 */
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
    query('from').optional().isISO8601().withMessage('from must be a valid date'),
    query('to').optional().isISO8601().withMessage('to must be a valid date'),
  ],
  validate,
  listMeetings
);

/**
 * @swagger
 * /api/meetings/{id}:
 *   get:
 *     summary: Get a meeting by ID
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Meeting details
 *       404:
 *         description: Meeting not found
 */
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid meeting ID')],
  validate,
  getMeeting
);

/**
 * @swagger
 * /api/meetings/{id}/analyze:
 *   post:
 *     summary: Analyze a meeting with AI (generates summary, action items, decisions, follow-ups)
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: AI analysis results with citations
 *       404:
 *         description: Meeting not found
 */
router.post(
  '/:id/analyze',
  [param('id').isMongoId().withMessage('Invalid meeting ID')],
  validate,
  analyzeMeetingHandler
);

module.exports = router;
