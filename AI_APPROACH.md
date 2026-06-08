# AI Approach

## Model

**Provider:** Groq  
**Model:** `llama3-8b-8192`  
**Temperature:** 0.1 (low — favors factual, consistent output)  
**Response Format:** `json_object` (enforced by Groq API)

---

## Prompt Design

The prompt is structured in three parts:

### 1. Role and Rules
The model is assigned the role of a meeting analyst with explicit grounding rules:
- Only use information present in the transcript
- Never invent attendees, decisions, or action items
- Every insight must include at least one citation with the exact timestamp

### 2. Context Injection
Meeting metadata (title, participants, date) and the full formatted transcript are injected:
```
[00:10] John: We should launch next Friday.
[00:20] Alice: I will prepare release notes.
```

### 3. Structured Output Schema
The model is given the exact JSON schema it must return, including citation structure. This eliminates ambiguity and makes parsing reliable.

---

## Citation Strategy

Each generated item (summary point, action item, decision, follow-up) includes a `citations` array:

```json
{
  "task": "Prepare release notes",
  "assignee": "Alice",
  "citations": [
    {
      "timestamp": "00:20",
      "speaker": "Alice",
      "text": "I will prepare release notes."
    }
  ]
}
```

Citations include the timestamp, speaker, and the relevant quote — giving full traceability back to the source transcript.

---

## Hallucination Prevention

### Layer 1: Prompt Constraints
The system prompt explicitly prohibits:
- Inventing attendees
- Inventing action items not explicitly stated
- Inventing decisions
- Adding any information not present in the transcript

### Layer 2: Post-Processing Validation
After receiving the AI response, `validateGrounding()` runs:
1. Builds a Set of valid timestamps from the actual transcript
2. Filters out any citation whose timestamp does not appear in the Set
3. Discards any insight that has zero valid citations remaining

This ensures that even if the model hallucinates a timestamp, it is removed before the response reaches the client.

---

## Output Validation Strategy

1. Response is parsed as JSON (Groq's `json_object` mode guarantees valid JSON)
2. Each top-level field is checked and defaults to an empty array if missing
3. Citation timestamps are cross-referenced against the transcript
4. Invalid citations are logged and removed
5. Items without valid citations are dropped entirely

---

## Known Limitations

1. **Short transcripts:** Very brief transcripts may yield few or no insights, which is correct behavior (no hallucination is preferred over wrong hallucination)
2. **Speaker name matching:** The model extracts assignee names from the transcript; if the same person is referred to differently (e.g., "Alice" vs "Dr. Smith"), the model may produce two separate entries
3. **Implicit decisions:** Decisions implied by context rather than explicitly stated may be missed; this is intentional (conservative grounding is preferred)
4. **Transcript quality:** Noisy or incorrectly transcribed text may reduce extraction quality
5. **Token limits:** Very long transcripts (>6000 tokens) may be truncated by the model context window
