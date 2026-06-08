const mongoose = require('mongoose');

const ACTION_ITEM_STATUS = {
  PENDING: 'PENDING',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
};

const citationSchema = new mongoose.Schema(
  {
    timestamp: { type: String, required: true },
    speaker: { type: String },
    text: { type: String },
  },
  { _id: false }
);

const reminderHistorySchema = new mongoose.Schema(
  {
    sentAt: { type: Date, default: Date.now },
    channel: { type: String, default: 'discord' },
    success: { type: Boolean, default: true },
    message: { type: String },
  },
  { _id: false }
);

const actionItemSchema = new mongoose.Schema(
  {
    task: {
      type: String,
      required: [true, 'Task description is required'],
      trim: true,
      maxlength: [500, 'Task cannot exceed 500 characters'],
    },
    assignee: {
      type: String,
      required: [true, 'Assignee is required'],
      trim: true,
    },
    dueDate: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: {
        values: Object.values(ACTION_ITEM_STATUS),
        message: `Status must be one of: ${Object.values(ACTION_ITEM_STATUS).join(', ')}`,
      },
      default: ACTION_ITEM_STATUS.PENDING,
    },
    meetingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Meeting',
      required: true,
    },
    citations: [citationSchema],
    reminderHistory: [reminderHistorySchema],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
actionItemSchema.index({ meetingId: 1 });
actionItemSchema.index({ status: 1 });
actionItemSchema.index({ assignee: 1 });
actionItemSchema.index({ dueDate: 1, status: 1 });

// Virtual: isOverdue
actionItemSchema.virtual('isOverdue').get(function () {
  return (
    this.status !== ACTION_ITEM_STATUS.COMPLETED &&
    this.dueDate &&
    this.dueDate < new Date()
  );
});

actionItemSchema.set('toJSON', { virtuals: true });
actionItemSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('ActionItem', actionItemSchema);
module.exports.ACTION_ITEM_STATUS = ACTION_ITEM_STATUS;
