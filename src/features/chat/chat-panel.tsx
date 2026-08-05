import {
  useEffect,
  useRef,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ArrowUpIcon, LoaderIcon } from "lucide-react";
import Markdown from "marked-react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { useReportingChat } from "./use-reporting-chat";
import type { ChatMessage, ChatRole } from "./types";

export const DEFAULT_SUGGESTED_PROMPTS = [
  "Get calls by agent",
  "What tables do we have?",
];

export type ChatPanelVariant = "page" | "sidePane";

const VARIANT_COPY = {
  page: {
    composerAriaLabel: "Ask Acme assistant",
    pendingLabel: "Generating...",
    placeholder: "Ask Acme about revenue, customers, or retention...",
    threadAriaLabel: "Chat messages",
  },
  sidePane: {
    composerAriaLabel: "Ask reporting assistant",
    pendingLabel: "Running reporting tool...",
    placeholder: "Ask a question...",
    threadAriaLabel: "Reporting assistant messages",
  },
} as const;

function ChatBubble({ children, role }: { children: string; role: ChatRole }) {
  return (
    <div
      className={`max-w-2xl py-3 text-sm ${
        role === "user"
          ? "ml-auto rounded-2xl bg-muted px-4 text-foreground"
          : "bg-background text-foreground"
      }`}
    >
      {role === "assistant" ? (
        <div className="typeset typeset-chat">
          <Markdown value={children} gfm breaks />
        </div>
      ) : (
        <span className="whitespace-pre-wrap">{children}</span>
      )}
    </div>
  );
}

export function ChatThread({
  ariaLabel,
  error,
  isPending,
  messages,
  pendingLabel,
  renderReport,
  variant,
}: {
  ariaLabel: string;
  error: string;
  isPending: boolean;
  messages: ChatMessage[];
  pendingLabel: string;
  renderReport?: (reportId: string) => ReactNode;
  variant: ChatPanelVariant;
}) {
  return (
    <div
      className={
        variant === "page"
          ? "mx-auto flex max-w-3xl flex-col gap-4 p-4"
          : "space-y-4 p-4"
      }
      role="log"
      aria-live="polite"
      aria-label={ariaLabel}
    >
      {messages.map((message) => (
        <div
          key={message.id}
          className={variant === "page" ? "flex flex-col gap-3" : "space-y-3"}
        >
          <ChatBubble role={message.role}>{message.content}</ChatBubble>
          {message.role === "assistant" && message.reportId
            ? renderReport?.(message.reportId)
            : null}
        </div>
      ))}

      {isPending ? (
        <div
          className={`inline-flex items-center gap-2 border bg-background text-sm text-muted-foreground ${
            variant === "page"
              ? "w-fit rounded-2xl px-4 py-3 shadow-sm"
              : "rounded-xl px-3 py-2"
          }`}
        >
          <LoaderIcon className="size-4 animate-spin" />
          {pendingLabel}
        </div>
      ) : null}

      {error ? (
        <div
          className={`border border-destructive/30 bg-destructive/10 text-sm text-destructive ${
            variant === "page"
              ? "rounded-2xl px-4 py-3"
              : "rounded-xl px-3 py-2"
          }`}
        >
          {error}
        </div>
      ) : null}
    </div>
  );
}

function handlePromptKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (
    event.key !== "Enter" ||
    event.shiftKey ||
    event.nativeEvent.isComposing
  ) {
    return;
  }
  event.preventDefault();
  event.currentTarget.form?.requestSubmit();
}

export function ChatComposer({
  ariaLabel,
  isPending,
  onPromptChange,
  onSubmit,
  placeholder,
  prompt,
  suggestedPrompts,
  variant,
}: {
  ariaLabel: string;
  isPending: boolean;
  onPromptChange: (prompt: string) => void;
  onSubmit: () => void;
  placeholder: string;
  prompt: string;
  suggestedPrompts: string[];
  variant: ChatPanelVariant;
}) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isPending && prompt.trim()) {
      onSubmit();
    }
  };

  return (
    <div
      className={
        variant === "page"
          ? "shrink-0 border-t bg-background p-4"
          : "shrink-0 border-t p-3"
      }
    >
      <div
        className={
          variant === "page"
            ? "mx-auto mb-3 flex max-w-3xl flex-wrap gap-2"
            : "mb-3 flex flex-wrap gap-2"
        }
      >
        {suggestedPrompts.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            className="cursor-pointer rounded-full border border-border/70 bg-background px-3 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:border-border hover:bg-muted/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60"
            disabled={isPending}
            onClick={() => onPromptChange(suggestion)}
          >
            {suggestion}
          </button>
        ))}
      </div>
      <form
        className={variant === "page" ? "mx-auto max-w-3xl" : undefined}
        onSubmit={handleSubmit}
      >
        <InputGroup
          className={
            variant === "page"
              ? "items-end rounded-xl bg-muted/20 p-2"
              : "items-end rounded-xl bg-background p-2"
          }
        >
          <InputGroupTextarea
            name="chat-prompt"
            value={prompt}
            onChange={(event) => onPromptChange(event.target.value)}
            onKeyDown={handlePromptKeyDown}
            className="min-h-16 px-3 py-2 text-sm"
            placeholder={placeholder}
            aria-label={ariaLabel}
          />
          <InputGroupAddon
            align="block-end"
            className="justify-end px-0 pb-0 pt-0"
          >
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              className="rounded-full [&_svg]:size-5"
              disabled={isPending || prompt.trim().length === 0}
              aria-label="Send"
            >
              <ArrowUpIcon />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </form>
    </div>
  );
}

export function ChatPanel({
  chat,
  renderReport,
  suggestedPrompts = DEFAULT_SUGGESTED_PROMPTS,
  variant,
}: {
  chat: ReturnType<typeof useReportingChat>;
  renderReport?: (reportId: string) => ReactNode;
  suggestedPrompts?: string[];
  variant: ChatPanelVariant;
}) {
  const { messages, prompt, isPending, error, setPrompt, submit } = chat;
  const copy = VARIANT_COPY[variant];
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const viewport = scrollAreaRef.current?.querySelector(
      "[data-radix-scroll-area-viewport]",
    );
    if (viewport instanceof HTMLDivElement) {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior: "smooth" });
    }
  }, [messages, isPending, error]);

  return (
    <div
      className={
        variant === "page"
          ? "flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border bg-background"
          : "flex min-h-0 flex-1 flex-col p-0"
      }
    >
      <ScrollArea
        ref={scrollAreaRef}
        className={
          variant === "page"
            ? "min-h-0 flex-1"
            : "min-h-0 flex-1 bg-muted/20 dark:bg-background"
        }
      >
        <ChatThread
          ariaLabel={copy.threadAriaLabel}
          error={error}
          isPending={isPending}
          messages={messages}
          pendingLabel={copy.pendingLabel}
          renderReport={renderReport}
          variant={variant}
        />
      </ScrollArea>
      <ChatComposer
        ariaLabel={copy.composerAriaLabel}
        isPending={isPending}
        onPromptChange={setPrompt}
        onSubmit={() => void submit()}
        placeholder={copy.placeholder}
        prompt={prompt}
        suggestedPrompts={suggestedPrompts}
        variant={variant}
      />
    </div>
  );
}
