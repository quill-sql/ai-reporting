import { ChatPanel } from "@/features/chat/chat-panel";
import { MessageReportEmbed } from "@/features/chat/message-report-embed";
import { useReportingChat } from "@/features/chat/use-reporting-chat";

export function ChatRoute() {
  const chat = useReportingChat({
    welcomeMessage: "Hi, I'm the Acme reporting assistant.",
    welcomeMessageId: "welcome",
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-4 lg:p-6">
      <ChatPanel
        chat={chat}
        variant="page"
        renderReport={(reportId) => (
          <MessageReportEmbed key={reportId} reportId={reportId} />
        )}
      />
    </div>
  );
}
