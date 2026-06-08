const express = require('express');
const { body, query, param } = require('express-validator');
const {
  createActionItem,
  updateActionItemStatus,
  listActionItems,
  getOverdueActionItems,
} = require('../controllers/actionItemController');
const authenticate = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(authenticate);

const VALID_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

/**
 * @swagger
 * tags:
 *   name: ActionItems
 *   description: Action item management endpoints
 */

/**
 * @swagger
 * /api/action-items/overdue:
 *   get:
 *     summary: Get all overdue action items
 *     tags: [ActionItems]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of overdue action items
 */
router.get('/overdue', getOverdueActionItems);

/**
 * @swagger
 * /api/action-items:
 *   post:
 *     summary: Create an action item manually
 *     tags: [ActionItems]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [task, assignee, meetingId]
 *             properties:
 *               task:
 *                 type: string
 *                 example: Prepare release notes
 *               assignee:
 *                 type: string
 *                 example: Alice
 *               dueDate:
 *                 type: string
 *                 format: date-time
 *                 example: "2026-06-01T00:00:00Z"
 *               meetingId:
 *                 type: string
 *               citations:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     timestamp:
 *                       type: string
 *                     speaker:
 *                       type: string
 *                     text:
 *                       type: string
 *     responses:
 *       201:
 *         description: Action item created
 *       422:
 *         description: Validation error
 */
router.post(
  '/',
  [
    body('task').trim().notEmpty().withMessage('Task is required').isLength({ max: 500 }),
    body('assignee').trim().notEmpty().withMessage('Assignee is required'),
    body('meetingId').isMongoId().withMessage('Valid meeting ID is required'),
    body('dueDate').optional().isISO8601().withMessage('Due date must be a valid ISO 8601 date'),
    body('citations').optional().isArray(),
    body('citations.*.timestamp').optional().notEmpty().withMessage('Citation timestamp required'),
  ],
  validate,
  createActionItem
);

/**
 * @swagger
 * /api/action-items:
 *   get:
 *     summary: List action items with filters
 *     tags: [ActionItems]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, IN_PROGRESS, COMPLETED]
 *       - in: query
 *         name: assignee
 *         schema:
 *           type: string
 *       - in: query
 *         name: meetingId
 *         schema:
 *           type: string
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
 *     responses:
 *       200:
 *         description: Paginated list of action items
 */
router.get(
  '/',
  [
    query('status').optional().isIn(VALID_STATUSES).withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),
    query('meetingId').optional().isMongoId().withMessage('Invalid meeting ID'),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
  ],
  validate,
  listActionItems
);

/**
 * @swagger
 * /api/action-items/{id}/status:
 *   patch:
 *     summary: Update action item status
 *     tags: [ActionItems]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, IN_PROGRESS, COMPLETED]
 *     responses:
 *       200:
 *         description: Status updated
 *       404:
 *         description: Action item not found
 */
router.patch(
  '/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid action item ID'),
    body('status')
      .notEmpty().withMessage('Status is required')
      .isIn(VALID_STATUSES).withMessage(`Status must be one of: ${VALID_STATUSES.join(', ')}`),
  ],
  validate,
  updateActionItemStatus
);

module.exports = router;
