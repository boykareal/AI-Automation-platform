import { HumanMessage } from "@langchain/core/messages";
import { getAuthUser } from "@/lib/helper";
import { getChatAgent } from "@/utils/agents/chatagent";

export async function POST(req: Request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return Response.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message.trim() : "";
    const incomingThreadId =
      typeof body?.threadId === "string" ? body.threadId.trim() : "";

    if (!message) {
      return Response.json({ message: "Message is required" }, { status: 400 });
    }

    const activeThreadId = incomingThreadId || crypto.randomUUID();
    const scopedThreadId = `${user._id.toString()}:${activeThreadId}`;

    const agent = await getChatAgent();
    const result = await agent.invoke(
      { messages: [new HumanMessage(message)] },
      { configurable: { thread_id: scopedThreadId } }
    );

    const lastMessage = result.messages[result.messages.length - 1];

    return Response.json(
      {
        message: lastMessage.content,
        threadId: activeThreadId,
      },
      { status: 200 }
    );
  } catch (error) {
    return Response.json(
      { message: `Error occurred while chatting: ${error}` },
      { status: 500 }
    );
  }
}
