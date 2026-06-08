const ActionItem = require('../models/ActionItem');
const Meeting = require('../models/Meeting');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const logger = require('../utils/logger');

const createActionItem = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const { task, assignee, dueDate, meetingId, citations } = req.body;

    // Verify meeting exists and belongs to user
    const meeting = await Meeting.findOne({ _id: meetingId, createdBy: req.user._id });
    if (!meeting) {
      return errorResponse(res, 'NOT_FOUND', 'Meeting not found', 404);
    }

    const actionItem = await ActionItem.create({
      task,
      assignee,
      dueDate: dueDate ? new Date(dueDate) : null,
      meetingId,
      citations: citations || [],
      createdBy: req.user._id,
    });

    logger.info('Action item created', { traceId, actionItemId: actionItem._id });

    return successResponse(res, { actionItem }, 201);
  } catch (err) {
    next(err);
  }
};

const updateActionItemStatus = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const { status } = req.body;

    const actionItem = await ActionItem.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!actionItem) {
      return errorResponse(res, 'NOT_FOUND', 'Action item not found', 404);
    }

    actionItem.status = status;
    await actionItem.save();

    logger.info('Action item status updated', {
      traceId,
      actionItemId: actionItem._id,
      status,
    });

    return successResponse(res, { actionItem });
  } catch (err) {
    next(err);
  }
};

const listActionItems = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = { createdBy: req.user._id };

    if (req.query.status) filter.status = req.query.status;
    if (req.query.assignee) filter.assignee = { $regex: req.query.assignee, $options: 'i' };
    if (req.query.meetingId) filter.meetingId = req.query.meetingId;

    const [actionItems, total] = await Promise.all([
      ActionItem.find(filter)
        .populate('meetingId', 'title meetingDate')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      ActionItem.countDocuments(filter),
    ]);

    logger.info('Action items listed', { traceId, count: actionItems.length });

    return paginatedResponse(res, { actionItems }, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    });
  } catch (err) {
    next(err);
  }
};

const getOverdueActionItems = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const now = new Date();

    const overdueItems = await ActionItem.find({
      createdBy: req.user._id,
      status: { $ne: 'COMPLETED' },
      dueDate: { $lt: now, $ne: null },
    })
      .populate('meetingId', 'title meetingDate')
      .sort({ dueDate: 1 });

    logger.info('Overdue action items fetched', { traceId, count: overdueItems.length });

    return successResponse(res, {
      overdue: overdueItems,
      count: overdueItems.length,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createActionItem,
  updateActionItemStatus,
  listActionItems,
  getOverdueActionItems,
};
