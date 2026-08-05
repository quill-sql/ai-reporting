import { quillConfig, quillTenants } from "./config";
import { NO_QUERY_YET } from "./constants";
import {
  extractAssistantTextFromSseEvents,
  extractDisplayTextFromSseEvent,
  extractReportIdFromSseEvents,
  extractReportIdFromToolEvent,
  parseAgentLightSseBlock,
  parseAgentLightSseEvents,
} from "./sse";
import type { AgentLightSseEvent } from "./types";

export type AgentLightMessageInput = Readonly<{
  role: "user" | "assistant";
  content: string;
}>;

export type RequestAgentLightReportOptions = {
  onTextChunk?: (chunk: string) => void;
  onReportId?: (reportId: string) => void;
  signal?: AbortSignal;
  state?: unknown;
};

export async function requestAgentLightReport(
  messages: readonly AgentLightMessageInput[],
  options: RequestAgentLightReportOptions = {},
) {
  const { onTextChunk, onReportId, signal, state } = options;
  const requestBody = {
    publicKey: quillConfig.publicKey,
    clientId: quillConfig.clientId,
    model: quillConfig.model,
    dashboardName: quillConfig.dashboardName,
    state: state ?? NO_QUERY_YET,
    // Strip chat UI fields (id, reportId) before sending to Quill.
    messages: messages.map(({ role, content }) => ({ role, content })),
    tenants: quillTenants,
  };
  const response = await fetch(quillConfig.aiEndpoint, {
    method: "POST",
    headers: {
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
    signal,
  });

  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(
      `Quill agent stream failed (${response.status}): ${responseText}`,
    );
  }

  const events: AgentLightSseEvent[] = [];

  const processEvent = (event: AgentLightSseEvent) => {
    events.push(event);

    if (typeof event !== "object") {
      const nextChunk = extractDisplayTextFromSseEvent(event);
      if (nextChunk) {
        onTextChunk?.(nextChunk);
      }
      return;
    }

    const reportId = extractReportIdFromToolEvent(event);
    if (reportId) {
      onReportId?.(reportId);
    }

    const nextChunk = extractDisplayTextFromSseEvent(event);
    if (nextChunk) {
      onTextChunk?.(nextChunk);
    }
  };

  if (!response.body) {
    const responseText = await response.text();
    parseAgentLightSseEvents(responseText).forEach(processEvent);
    return {
      reportId: extractReportIdFromSseEvents(events),
      assistantText: extractAssistantTextFromSseEvents(events),
    };
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true }).replace(/\r/g, "");
    let separatorIndex = buffer.indexOf("\n\n");

    while (separatorIndex !== -1) {
      const block = buffer.slice(0, separatorIndex);
      buffer = buffer.slice(separatorIndex + 2);
      const event = parseAgentLightSseBlock(block);
      if (event) {
        processEvent(event);
      }
      separatorIndex = buffer.indexOf("\n\n");
    }
  }

  buffer += decoder.decode().replace(/\r/g, "");
  if (buffer.trim().length > 0) {
    const trailingEvent = parseAgentLightSseBlock(buffer);
    if (trailingEvent) {
      processEvent(trailingEvent);
    }
  }

  return {
    reportId: extractReportIdFromSseEvents(events),
    assistantText: extractAssistantTextFromSseEvents(events),
  };
}
