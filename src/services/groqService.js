const Groq = require('groq-sdk');
const logger = require('../utils/logger');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

/**
 * Builds a grounded prompt that forces citations from the transcript only.
 */
const buildAnalysisPrompt = (meeting) => {
  const transcriptText = meeting.transcript
    .map((seg) => `[${seg.timestamp}] ${seg.speaker}: ${seg.text}`)
    .join('\n');

  return `You are a meeting analyst. Your ONLY source of information is the transcript below.

RULES (strictly enforced):
- Do NOT invent any information not present in the transcript.
- Every generated insight MUST include at least one citation with the exact timestamp from the transcript.
- If you cannot find evidence for a point in the transcript, do not include it.
- Assignees for action items must be names actually mentioned in the transcript.
- Do not add attendees, decisions, or action items that are not explicitly stated.

MEETING DETAILS:
Title: ${meeting.title}
Participants: ${meeting.participants.join(', ')}
Date: ${new Date(meeting.meetingDate).toISOString()}

TRANSCRIPT:
${transcriptText}

Return ONLY a valid JSON object (no markdown, no extra text) with this exact structure:
{
  "summary": [
    {
      "text": "concise summary point",
      "citations": [{ "timestamp": "MM:SS", "speaker": "Name", "text": "relevant quote from transcript" }]
    }
  ],
  "actionItems": [
    {
      "task": "specific task description",
      "assignee": "Person Name",
      "citations": [{ "timestamp": "MM:SS", "speaker": "Name", "text": "relevant quote" }]
    }
  ],
  "decisions": [
    {
      "text": "decision made",
      "citations": [{ "timestamp": "MM:SS", "speaker": "Name", "text": "relevant quote" }]
    }
  ],
  "followUpSuggestions": [
    {
      "text": "follow-up suggestion grounded in transcript",
      "citations": [{ "timestamp": "MM:SS", "speaker": "Name", "text": "relevant quote" }]
    }
  ]
}`;
};

/**
 * Validates AI output to ensure all citations reference actual transcript timestamps.
 */
const validateGrounding = (analysis, transcript) => {
  const validTimestamps = new Set(transcript.map((seg) => seg.timestamp));

  const validateCitations = (items, category) => {
    return items.map((item) => ({
      ...item,
      citations: item.citations.filter((cite) => {
        const valid = validTimestamps.has(cite.timestamp);
        if (!valid) {
          logger.warn(`Removing invalid citation timestamp ${cite.timestamp} from ${category}`);
        }
        return valid;
      }),
    })).filter((item) => item.citations.length > 0); // Remove items with no valid citations
  };

  return {
    summary: validateCitations(analysis.summary || [], 'summary'),
    actionItems: validateCitations(analysis.actionItems || [], 'actionItems'),
    decisions: validateCitations(analysis.decisions || [], 'decisions'),
    followUpSuggestions: validateCitations(analysis.followUpSuggestions || [], 'followUpSuggestions'),
  };
};

/**
 * Analyzes a meeting using Groq LLM.
 * Returns grounded, citation-backed insights.
 */
const analyzeMeeting = async (meeting, traceId) => {
  logger.info('Starting AI analysis', { traceId, meetingId: meeting._id });

  const prompt = buildAnalysisPrompt(meeting);

  let rawContent;
  try {
    const completion = await groq.chat.completions.create({
      model: 'llama3-8b-8192',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1, // Low temperature for more factual, grounded output
      max_tokens: 2048,
      response_format: { type: 'json_object' },
    });

    rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) throw new Error('Empty response from Groq');

    logger.debug('Groq raw response received', { traceId, length: rawContent.length });
  } catch (err) {
    logger.error('Groq API call failed', { traceId, error: err.message });
    throw new Error(`AI analysis failed: ${err.message}`);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    logger.error('Failed to parse Groq JSON response', { traceId, rawContent });
    throw new Error('AI returned malformed JSON');
  }

  // Validate and filter citations against actual transcript
  const validated = validateGrounding(parsed, meeting.transcript);

  logger.info('AI analysis complete', {
    traceId,
    summaryCount: validated.summary.length,
    actionItemsCount: validated.actionItems.length,
    decisionsCount: validated.decisions.length,
    followUpsCount: validated.followUpSuggestions.length,
  });

  return validated;
};

module.exports = { analyzeMeeting };
