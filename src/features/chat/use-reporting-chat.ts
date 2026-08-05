import { useCallback, useEffect, useRef, useState } from "react";
import { requestAgentLightReport } from "@/integrations/quill/client";
import type { ChatMessage, ChatRole } from "./types";

let fallbackId = 0;

function createMessageId(role: ChatRole): string {
  const uniquePart =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${(fallbackId += 1)}`;
  return `${uniquePart}-${role}`;
}

export type UseReportingChatOptions = {
  welcomeMessage: string;
  welcomeMessageId?: string;
  state?: unknown;
  onReportGenerated?: (reportId: string) => void;
  reportGeneratedMessage?: string;
};

export function useReportingChat(options: UseReportingChatOptions) {
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: options.welcomeMessageId ?? createMessageId("assistant"),
      role: "assistant",
      content: options.welcomeMessage,
    },
  ]);
  const messagesRef = useRef(messages);
  const [prompt, setPrompt] = useState("");
  const [isPending, setIsPending] = useState(false);
  const pendingRef = useRef(false);
  const [error, setError] = useState("");
  const abortControllerRef = useRef<AbortController | null>(null);

  const replaceMessages = useCallback(
    (updater: (previous: ChatMessage[]) => ChatMessage[]) => {
      setMessages((previous) => {
        const next = updater(previous);
        messagesRef.current = next;
        return next;
      });
    },
    [],
  );

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const submit = useCallback(
    async (promptOverride?: string) => {
      const submitted = (promptOverride ?? prompt).trim();
      if (!submitted || pendingRef.current) {
        return;
      }

      pendingRef.current = true;
      setIsPending(true);
      setError("");
      setPrompt("");

      const userMessage: ChatMessage = {
        id: createMessageId("user"),
        role: "user",
        content: submitted,
      };
      const assistantMessageId = createMessageId("assistant");
      const requestMessages = [...messagesRef.current, userMessage];
      replaceMessages(() => [
        ...requestMessages,
        {
          id: assistantMessageId,
          role: "assistant",
          content: "",
        },
      ]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        let streamedAssistantText = "";
        const result = await requestAgentLightReport(requestMessages, {
          signal: controller.signal,
          state: optionsRef.current.state,
          onTextChunk: (chunk) => {
            streamedAssistantText += chunk;
            replaceMessages((previous) =>
              previous.map((message) =>
                message.id === assistantMessageId
                  ? { ...message, content: streamedAssistantText }
                  : message,
              ),
            );
          },
        });

        const finalAssistantText =
          streamedAssistantText.trim() ||
          result.assistantText ||
          (result.reportId
            ? (optionsRef.current.reportGeneratedMessage ??
              "I ran the reporting tool and loaded the report.")
            : "");
        replaceMessages((previous) =>
          previous.map((message) =>
            message.id === assistantMessageId
              ? {
                  ...message,
                  content: finalAssistantText,
                  reportId: result.reportId ?? undefined,
                }
              : message,
          ),
        );

        if (result.reportId) {
          optionsRef.current.onReportGenerated?.(result.reportId);
        }
      } catch (caught) {
        replaceMessages((previous) =>
          previous.filter((message) => message.id !== assistantMessageId),
        );
        if (!(caught instanceof Error && caught.name === "AbortError")) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Unknown error while calling Quill AI.",
          );
        }
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          pendingRef.current = false;
          setIsPending(false);
        }
      }
    },
    [prompt, replaceMessages],
  );

  useEffect(() => cancel, [cancel]);

  return {
    messages,
    prompt,
    setPrompt,
    isPending,
    error,
    submit,
    cancel,
  };
}
