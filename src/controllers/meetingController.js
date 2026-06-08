const Meeting = require('../models/Meeting');
const ActionItem = require('../models/ActionItem');
const { analyzeMeeting } = require('../services/groqService');
const { successResponse, errorResponse, paginatedResponse } = require('../utils/response');
const logger = require('../utils/logger');

const createMeeting = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const { title, participants, meetingDate, transcript } = req.body;

    const meeting = await Meeting.create({
      title,
      participants,
      meetingDate,
      transcript,
      createdBy: req.user._id,
    });

    logger.info('Meeting created', { traceId, meetingId: meeting._id });

    return successResponse(res, { meeting }, 201);
  } catch (err) {
    next(err);
  }
};

const getMeeting = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const meeting = await Meeting.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!meeting) {
      return errorResponse(res, 'NOT_FOUND', 'Meeting not found', 404);
    }

    logger.info('Meeting fetched', { traceId, meetingId: meeting._id });

    return successResponse(res, { meeting });
  } catch (err) {
    next(err);
  }
};

const listMeetings = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { createdBy: req.user._id };

    if (req.query.title) {
      filter.title = { $regex: req.query.title, $options: 'i' };
    }
    if (req.query.from) {
      filter.meetingDate = { ...filter.meetingDate, $gte: new Date(req.query.from) };
    }
    if (req.query.to) {
      filter.meetingDate = { ...filter.meetingDate, $lte: new Date(req.query.to) };
    }

    const [meetings, total] = await Promise.all([
      Meeting.find(filter)
        .select('-transcript -analysis')
        .sort({ meetingDate: -1 })
        .skip(skip)
        .limit(limit),
      Meeting.countDocuments(filter),
    ]);

    logger.info('Meetings listed', { traceId, count: meetings.length, total });

    return paginatedResponse(res, { meetings }, {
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

const analyzeMeetingHandler = async (req, res, next) => {
  const traceId = res.locals.traceId;
  try {
    const meeting = await Meeting.findOne({
      _id: req.params.id,
      createdBy: req.user._id,
    });

    if (!meeting) {
      return errorResponse(res, 'NOT_FOUND', 'Meeting not found', 404);
    }

    // Run AI analysis
    const analysis = await analyzeMeeting(meeting, traceId);

    // Save analysis to meeting
    meeting.analysis = { ...analysis, analyzedAt: new Date() };
    await meeting.save();

    // Auto-create action items from AI analysis
    if (analysis.actionItems && analysis.actionItems.length > 0) {
      const actionItemDocs = analysis.actionItems.map((item) => ({
        task: item.task,
        assignee: item.assignee,
        meetingId: meeting._id,
        citations: item.citations,
        createdBy: req.user._id,
        status: 'PENDING',
      }));

      await ActionItem.insertMany(actionItemDocs);
      logger.info('Action items auto-created from analysis', {
        traceId,
        meetingId: meeting._id,
        count: actionItemDocs.length,
      });
    }

    logger.info('Meeting analysis complete', { traceId, meetingId: meeting._id });

    return successResponse(res, {
      meetingId: meeting._id,
      analysis: meeting.analysis,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { createMeeting, getMeeting, listMeetings, analyzeMeetingHandler };
