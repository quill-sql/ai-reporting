import { describe, expect, it } from "vitest";

import {
  extractAssistantTextFromSseEvents,
  extractReportIdFromSseEvents,
  parseAgentLightSseBlock,
  parseAgentLightSseEvents,
} from "@/integrations/quill/sse";

describe("Quill agent-light SSE parsing", () => {
  it("joins plain JSON string deltas", () => {
    const events = parseAgentLightSseEvents(
      'data: "Hello "\n\ndata: "world"\n\n',
    );

    expect(events).toEqual(["Hello ", "world"]);
    expect(extractAssistantTextFromSseEvents(events)).toBe("Hello world");
  });

  it("joins object deltas", () => {
    const events = parseAgentLightSseEvents(
      'data: {"type":"text-delta","delta":"Hello "}\n\n' +
        'data: {"delta":"there"}\n\n',
    );

    expect(extractAssistantTextFromSseEvents(events)).toBe("Hello there");
  });

  it("extracts the latest generated report id from tool events", () => {
    expect(
      extractReportIdFromSseEvents([
        {
          type: "tool-result",
          result: { generatedSql: "select 1", reportId: "report-old-123" },
        },
        {
          type: "tool-output-available",
          output: {
            data: { chartType: "bar", report_id: "report-new-456" },
          },
        },
      ]),
    ).toBe("report-new-456");
  });

  it("preserves malformed data without throwing", () => {
    expect(parseAgentLightSseBlock("data: not-json")).toEqual({
      data: "not-json",
    });
    expect(parseAgentLightSseBlock("event: ping")).toBeNull();
  });

  it("ignores DONE sentinels", () => {
    expect(parseAgentLightSseEvents("data: [DONE]\n\n")).toEqual([]);
  });

  it("propagates stream errors", () => {
    expect(() =>
      extractAssistantTextFromSseEvents([{ error: "  stream failed  " }]),
    ).toThrow("stream failed");
  });
});
