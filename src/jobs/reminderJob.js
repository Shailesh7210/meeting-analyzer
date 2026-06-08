const cron = require('node-cron');
const { v4: uuidv4 } = require('uuid');
const ActionItem = require('../models/ActionItem');
const { sendDiscordReminder, sendDiscordBatchSummary } = require('../services/discordService');
const logger = require('../utils/logger');

/**
 * Finds all overdue action items and sends Discord reminders.
 * Records reminder history on each action item.
 */
const runReminderJob = async () => {
  const traceId = `cron-${uuidv4()}`;
  logger.info('Reminder job started', { traceId });

  try {
    const now = new Date();

    const overdueItems = await ActionItem.find({
      status: { $ne: 'COMPLETED' },
      dueDate: { $lt: now, $ne: null },
    }).populate('meetingId', 'title');

    if (overdueItems.length === 0) {
      logger.info('No overdue action items found', { traceId });
      return;
    }

    logger.info(`Found ${overdueItems.length} overdue action items`, { traceId });

    // Send individual reminders and record history
    const results = await Promise.allSettled(
      overdueItems.map(async (item) => {
        const result = await sendDiscordReminder(item, traceId);

        // Record reminder history
        item.reminderHistory.push({
          sentAt: new Date(),
          channel: 'discord',
          success: result.success,
          message: result.message,
        });
        await item.save();

        return { itemId: item._id, ...result };
      })
    );

    // Send batch summary
    await sendDiscordBatchSummary(overdueItems, traceId);

    const succeeded = results.filter((r) => r.status === 'fulfilled' && r.value.success).length;
    const failed = results.length - succeeded;

    logger.info('Reminder job completed', { traceId, total: overdueItems.length, succeeded, failed });
  } catch (err) {
    logger.error('Reminder job failed', { traceId, error: err.message });
  }
};

/**
 * Initializes and starts the cron scheduler.
 */
const startReminderScheduler = () => {
  const schedule = process.env.REMINDER_CRON_SCHEDULE || '0 * * * *'; // Default: every hour

  if (!cron.validate(schedule)) {
    logger.error(`Invalid cron schedule: ${schedule}`);
    return;
  }

  logger.info(`Reminder scheduler started with schedule: "${schedule}"`);

  cron.schedule(schedule, runReminderJob, {
    scheduled: true,
    timezone: 'UTC',
  });
};

module.exports = { startReminderScheduler, runReminderJob };
