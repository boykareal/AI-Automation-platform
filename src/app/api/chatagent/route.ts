import mongoose from "mongoose";
import { HumanMessage } from "@langchain/core/messages";
import { getAuthUser } from "@/lib/helper";
import Agent from "@/models/agent.model";
import { getChatAgent } from "@/utils/agents/chatagent";

function buildAgentSystemPrompt(agent: {
  name: string;
  instructions: string;
  knowledgeBase: string;
}): string {
  return [
    `You are "${agent.name}", a custom AI agent on the Automus.AI platform.`,
    `When asked your name or who you are, identify yourself strictly as "${agent.name}" — do not introduce yourself as Gemini or as an underlying LLM/model unless the user explicitly asks what model powers you.`,
    "Always follow the Instructions and rely on the Knowledge Base below.",
    "",
    "Instructions:",
    agent.instructions,
    "",
    "Knowledge Base:",
    agent.knowledgeBase,
  ].join("\n");
}

function extractTextChunk(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (
          part &&
          typeof part === "object" &&
          "type" in part &&
          part.type === "text" &&
          "text" in part &&
          typeof part.text === "string"
        ) {
          return part.text;
        }
        return "";
      })
      .join("");
  }
  return "";
}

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
    const agentId =
      typeof body?.agentId === "string" ? body.agentId.trim() : "";

    if (!message) {
      return Response.json({ message: "Message is required" }, { status: 400 });
    }

    let systemPrompt: string | undefined;
    let threadScope = user._id.toString();

    if (agentId) {
      if (!mongoose.Types.ObjectId.isValid(agentId)) {
        return Response.json({ message: "Invalid agent id" }, { status: 400 });
      }

      const selectedAgent = await Agent.findOne({
        _id: agentId,
        userId: user._id,
      });

      if (!selectedAgent) {
        return Response.json({ message: "Agent not found" }, { status: 404 });
      }

      if (!selectedAgent.isActive) {
        return Response.json(
          { message: "This agent is paused. Activate it before chatting." },
          { status: 403 }
        );
      }

      systemPrompt = buildAgentSystemPrompt({
        name: selectedAgent.name,
        instructions: selectedAgent.instructions,
        knowledgeBase: selectedAgent.knowledgeBase,
      });
      threadScope = `${user._id.toString()}:${selectedAgent._id.toString()}`;
    }

    const activeThreadId = incomingThreadId || crypto.randomUUID();
    const scopedThreadId = `${threadScope}:${activeThreadId}`;
    const agent = await getChatAgent();

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
        };

        const streamStart = performance.now();
        let totalChunks = 0;
        let textChunks = 0;
        let firstTextMs: number | null = null;
        let lastTextMs: number | null = null;
        let firstChunkShape = "";

        try {
          send({ type: "meta", threadId: activeThreadId });

          const eventStream = await agent.stream(
            { messages: [new HumanMessage(message)] },
            {
              streamMode: "messages",
              configurable: {
                thread_id: scopedThreadId,
                ...(systemPrompt ? { systemPrompt } : {}),
              },
            }
          );

          for await (const [chunk, metadata] of eventStream) {
            totalChunks += 1;
            if (!firstChunkShape) {
              firstChunkShape = `node=${String(metadata?.langgraph_node)} type=${typeof chunk?.content} isArray=${Array.isArray(chunk?.content)} keys=${Array.isArray(chunk?.content) ? chunk.content.map((p: unknown) => (p && typeof p === "object" && "type" in p ? String((p as { type: unknown }).type) : typeof p)).join(",") : "n/a"}`;
            }
            if (metadata?.langgraph_node !== "chat") continue;
            const text = extractTextChunk(chunk.content);
            if (text) {
              const nowMs = Math.round(performance.now() - streamStart);
              if (firstTextMs === null) firstTextMs = nowMs;
              lastTextMs = nowMs;
              textChunks += 1;
              send({ type: "token", content: text });
            }
          }

          console.log(
            `[stream debug] totalChunks=${totalChunks} textChunks=${textChunks} firstTextMs=${firstTextMs} lastTextMs=${lastTextMs} first=${firstChunkShape}`
          );

          send({ type: "done" });
        } catch (error) {
          send({
            type: "error",
            message: `Error occurred while chatting: ${error}`,
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    return Response.json(
      { message: `Error occurred while chatting: ${error}` },
      { status: 500 }
    );
  }
}
