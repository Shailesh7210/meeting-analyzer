const mongoose = require('mongoose');

const transcriptSegmentSchema = new mongoose.Schema(
  {
    timestamp: {
      type: String,
      required: [true, 'Timestamp is required'],
    },
    speaker: {
      type: String,
      required: [true, 'Speaker is required'],
      trim: true,
    },
    text: {
      type: String,
      required: [true, 'Text is required'],
      trim: true,
    },
  },
  { _id: false }
);

const citationSchema = new mongoose.Schema(
  {
    timestamp: { type: String, required: true },
    speaker: { type: String },
    text: { type: String },
  },
  { _id: false }
);

const summaryItemSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    citations: [citationSchema],
  },
  { _id: false }
);

const decisionSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    citations: [citationSchema],
  },
  { _id: false }
);

const followUpSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    citations: [citationSchema],
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    summary: [summaryItemSchema],
    decisions: [decisionSchema],
    followUpSuggestions: [followUpSchema],
    analyzedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const meetingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Meeting title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    participants: {
      type: [String],
      required: [true, 'Participants are required'],
      validate: {
        validator: (arr) =>
          arr.length > 0 &&
          arr.every((email) => /^\S+@\S+\.\S+$/.test(email)),
        message: 'All participants must be valid email addresses',
      },
    },
    meetingDate: {
      type: Date,
      required: [true, 'Meeting date is required'],
    },
    transcript: {
      type: [transcriptSegmentSchema],
      required: [true, 'Transcript is required'],
      validate: {
        validator: (arr) => arr.length > 0,
        message: 'Transcript must have at least one segment',
      },
    },
    analysis: {
      type: analysisSchema,
      default: null,
    },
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

// Index for efficient querying
meetingSchema.index({ createdBy: 1, meetingDate: -1 });
meetingSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Meeting', meetingSchema);
