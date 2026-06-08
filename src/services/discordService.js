const logger = require('../utils/logger');

/**
 * Sends a reminder notification to Discord via webhook.
 */
const sendDiscordReminder = async (actionItem, traceId) => {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    logger.warn('DISCORD_WEBHOOK_URL not configured, skipping notification', { traceId });
    return { success: false, message: 'Discord webhook not configured' };
  }

  const dueDateStr = actionItem.dueDate
    ? new Date(actionItem.dueDate).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'No due date set';

  const overdueBy = actionItem.dueDate
    ? Math.ceil((new Date() - new Date(actionItem.dueDate)) / (1000 * 60 * 60 * 24))
    : null;

  const embed = {
    title: '⚠️ Overdue Action Item Reminder',
    color: 0xff4444,
    fields: [
      { name: '📋 Task', value: actionItem.task, inline: false },
      { name: '👤 Assigned To', value: actionItem.assignee, inline: true },
      { name: '📅 Due Date', value: dueDateStr, inline: true },
      { name: '⏰ Status', value: actionItem.status, inline: true },
      ...(overdueBy ? [{ name: '🔴 Overdue By', value: `${overdueBy} day(s)`, inline: true }] : []),
    ],
    footer: {
      text: `Meeting ID: ${actionItem.meetingId} | Action Item ID: ${actionItem._id}`,
    },
    timestamp: new Date().toISOString(),
  };

  const payload = {
    username: 'Hintro Meeting Bot',
    avatar_url: 'https://cdn-icons-png.flaticon.com/512/8649/8649595.png',
    embeds: [embed],
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Discord API error ${response.status}: ${text}`);
    }

    logger.info('Discord reminder sent successfully', {
      traceId,
      actionItemId: actionItem._id,
      assignee: actionItem.assignee,
    });

    return { success: true, message: 'Discord reminder sent' };
  } catch (err) {
    logger.error('Failed to send Discord reminder', {
      traceId,
      actionItemId: actionItem._id,
      error: err.message,
    });
    return { success: false, message: err.message };
  }
};

/**
 * Sends a batch summary of overdue items to Discord.
 */
const sendDiscordBatchSummary = async (overdueItems, traceId) => {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl || overdueItems.length === 0) return;

  const itemList = overdueItems
    .slice(0, 10) // Discord embed field value limit
    .map((item) => `• **${item.task}** → ${item.assignee}`)
    .join('\n');

  const payload = {
    username: 'Hintro Meeting Bot',
    embeds: [
      {
        title: `🔔 Overdue Reminder Summary — ${overdueItems.length} item(s)`,
        description: itemList,
        color: 0xff8800,
        footer: { text: `Scheduled reminder run at ${new Date().toISOString()}` },
      },
    ],
  };

  try {
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    logger.info('Discord batch summary sent', { traceId, count: overdueItems.length });
  } catch (err) {
    logger.error('Failed to send Discord batch summary', { traceId, error: err.message });
  }
};

module.exports = { sendDiscordReminder, sendDiscordBatchSummary };
