import type { AgentLightEvent, AgentLightSseEvent } from "./types";

/** Rejects SQL / prose mistaken for ids; allows typical Quill/mongo-style ids. */
export function isPlausibleReportIdToken(id: string): boolean {
  const token = id.trim();
  if (token.length < 8 || token.length > 128) {
    return false;
  }
  if (/\s/.test(token)) {
    return false;
  }
  if (/^(select|insert|update|delete|with)\b/i.test(token)) {
    return false;
  }
  return /^[a-zA-Z0-9_.-]+$/.test(token);
}

function toolPayloadGeneratedReport(payload: Record<string, unknown>): boolean {
  return (
    typeof payload.generatedSql === "string" ||
    typeof payload.sql === "string" ||
    typeof payload.chartType === "string"
  );
}

function reportIdFromRecord(record: Record<string, unknown>): string | null {
  if (!toolPayloadGeneratedReport(record)) {
    return null;
  }

  const reportId = record.reportId ?? record.report_id;
  return typeof reportId === "string" && isPlausibleReportIdToken(reportId)
    ? reportId.trim()
    : null;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  return value as Record<string, unknown>;
}

export function extractReportIdFromToolEvent(
  event: AgentLightEvent,
): string | null {
  if (event.type === "tool-result") {
    const record = asRecord(event.result);
    return record ? reportIdFromRecord(record) : null;
  }

  if (event.type === "tool-output-available") {
    const output = asRecord(event.output);
    const data = asRecord(output?.data);
    return data ? reportIdFromRecord(data) : null;
  }

  return null;
}

export function extractReportIdFromSseEvents(
  events: AgentLightSseEvent[],
): string | null {
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (typeof event !== "object") {
      continue;
    }
    const reportId = extractReportIdFromToolEvent(event);
    if (reportId) {
      return reportId;
    }
  }

  return null;
}

export function extractAssistantText(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }

  const record = payload as Record<string, unknown>;
  const direct = record.response_text ?? record.content;
  return typeof direct === "string" ? direct : "";
}

export function parseAgentLightSseEvents(raw: string): AgentLightSseEvent[] {
  const events: AgentLightSseEvent[] = [];
  const blocks = raw.replace(/\r/g, "").split("\n\n");

  for (const block of blocks) {
    const event = parseAgentLightSseBlock(block);
    if (event) {
      events.push(event);
    }
  }

  return events;
}

export function parseAgentLightSseBlock(
  block: string,
): AgentLightSseEvent | null {
  const data = block
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.replace(/^data:\s?/, ""))
    .join("");

  if (!data || data === "[DONE]") {
    return null;
  }

  try {
    return JSON.parse(data) as AgentLightSseEvent;
  } catch {
    return { data };
  }
}

/**
 * Mirrors quillStream's handleEvent text extraction: agent-light streams plain
 * JSON strings in `data:` lines, not only `{ type: "text-delta", delta }`.
 */
export function extractDisplayTextFromSseEvent(
  event: AgentLightSseEvent,
): string {
  if (typeof event === "string") {
    return event;
  }
  if (event.type === "text-delta" && typeof event.delta === "string") {
    return event.delta;
  }
  if (typeof event.delta === "string") {
    return event.delta;
  }
  if (typeof event.text === "string") {
    return event.text;
  }

  return "";
}

export function extractAssistantTextFromSseEvents(
  events: AgentLightSseEvent[],
): string {
  const error = events.find(
    (event) =>
      typeof event === "object" &&
      event !== null &&
      typeof event.error === "string",
  ) as AgentLightEvent | undefined;
  if (typeof error?.error === "string" && error.error.trim().length > 0) {
    throw new Error(error.error.trim());
  }

  const streamedText = events
    .map((event) => extractDisplayTextFromSseEvent(event))
    .join("")
    .trim();

  if (streamedText.length > 0) {
    return streamedText;
  }

  return events
    .filter((event): event is AgentLightEvent => typeof event === "object")
    .map((event) => extractAssistantText(event))
    .filter(Boolean)
    .join("");
}
