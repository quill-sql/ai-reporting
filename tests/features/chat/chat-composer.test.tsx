import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { ChatComposer, ChatThread } from "@/features/chat/chat-panel";

function ComposerHarness({
  isPending = false,
  onSubmit,
}: {
  isPending?: boolean;
  onSubmit: () => void;
}) {
  const [prompt, setPrompt] = useState("");

  return (
    <ChatComposer
      ariaLabel="Message"
      isPending={isPending}
      onPromptChange={setPrompt}
      onSubmit={onSubmit}
      placeholder="Ask a question"
      prompt={prompt}
      suggestedPrompts={[]}
      variant="page"
    />
  );
}

describe("ChatThread", () => {
  it("formats Markdown in assistant messages", () => {
    render(
      <ChatThread
        ariaLabel="Messages"
        error=""
        isPending={false}
        messages={[
          {
            id: "assistant-message",
            role: "assistant",
            content: "A **formatted** response.",
          },
        ]}
        pendingLabel="Generating..."
        variant="page"
      />,
    );

    expect(screen.getByText("formatted").tagName).toBe("STRONG");
  });
});

describe("ChatComposer", () => {
  it("submits a non-empty prompt with Enter", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ComposerHarness onSubmit={onSubmit} />);

    await user.type(screen.getByRole("textbox", { name: "Message" }), "Hello");
    await user.keyboard("{Enter}");

    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("allows Shift+Enter without submitting", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<ComposerHarness onSubmit={onSubmit} />);
    const composer = screen.getByRole("textbox", { name: "Message" });

    await user.type(composer, "First line");
    await user.keyboard("{Shift>}{Enter}{/Shift}");

    expect(onSubmit).not.toHaveBeenCalled();
    expect(composer).toHaveValue("First line\n");
  });

  it("disables submission while pending or empty", () => {
    const onSubmit = vi.fn();
    const { rerender } = render(<ComposerHarness onSubmit={onSubmit} />);

    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();

    rerender(<ComposerHarness isPending onSubmit={onSubmit} />);
    const composer = screen.getByRole("textbox", {
      name: "Message",
    }) as HTMLTextAreaElement;
    fireEvent.submit(composer.form!);

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
});
