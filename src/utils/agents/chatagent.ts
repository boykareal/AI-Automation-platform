import { SystemMessage } from "@langchain/core/messages";
import type { RunnableConfig } from "@langchain/core/runnables";
import { ChatGoogle } from "@langchain/google/node";
import {
    END,
    MessagesAnnotation,
    START,
    StateGraph,
} from "@langchain/langgraph";
import {
    MongoDBSaver,
    type MongoDBSaverParams,
} from "@langchain/langgraph-checkpoint-mongodb";
import connectDB from "@/lib/db";

const llm = new ChatGoogle({
    model: "gemini-4-hydrogen",
    reasoningEffort: "low",
    streaming: true,
    maxRetries: 2,
});

async function chatNode(
    state: typeof MessagesAnnotation.State,
    config: RunnableConfig
) {
    const systemPrompt = config.configurable?.systemPrompt;
    const messages =
        typeof systemPrompt === "string" && systemPrompt.trim()
            ? [new SystemMessage(systemPrompt), ...state.messages]
            : state.messages;

    const response = await llm.invoke(messages, config);
    return { messages: [response] };
}

const workflow = new StateGraph(MessagesAnnotation)
    .addNode("chat", chatNode)
    .addEdge(START, "chat")
    .addEdge("chat", END);

type CompiledChatAgent = ReturnType<typeof createCompiledChatAgent>;

function createCompiledChatAgent(checkpointer: MongoDBSaver) {
    return workflow.compile({ checkpointer });
}

interface ChatAgentCache {
    checkpointerPromise: Promise<MongoDBSaver> | null;
    agentPromise: Promise<CompiledChatAgent> | null;
}

const globalForChatAgent = globalThis as typeof globalThis & {
    chatAgentCache?: ChatAgentCache;
};

const cache: ChatAgentCache = globalForChatAgent.chatAgentCache ?? {
    checkpointerPromise: null,
    agentPromise: null,
};
globalForChatAgent.chatAgentCache = cache;

export async function getCheckpointer(): Promise<MongoDBSaver> {
    if (!cache.checkpointerPromise) {
        cache.checkpointerPromise = (async () => {
            const mongooseInstance = await connectDB();
            const client = mongooseInstance.connection.getClient();

            const checkpointer = new MongoDBSaver({
                client: client as unknown as MongoDBSaverParams["client"],
                dbName: mongooseInstance.connection.name || undefined,
                checkpointCollectionName: "checkpoints",
                checkpointWritesCollectionName: "checkpoint_writes",
                enableTimestamps: true,
            });

            const setupErrors = await checkpointer.setup();
            if (setupErrors.length > 0) {
                const messages = setupErrors.map((err) => err.message).join("; ");
                throw new Error(`MongoDBSaver setup failed: ${messages}`);
            }

            return checkpointer;
        })().catch((error) => {
            cache.checkpointerPromise = null;
            throw error;
        });
    }

    return cache.checkpointerPromise;
}

export async function getChatAgent(): Promise<CompiledChatAgent> {
    if (process.env.NODE_ENV === "production") {
        if (!cache.agentPromise) {
            cache.agentPromise = getCheckpointer()
                .then((checkpointer) => createCompiledChatAgent(checkpointer))
                .catch((error) => {
                    cache.agentPromise = null;
                    throw error;
                });
        }
        return cache.agentPromise;
    }

    // In dev, recompile with the cached checkpointer so HMR edits to chatNode apply immediately.
    const checkpointer = await getCheckpointer();
    return createCompiledChatAgent(checkpointer);
}

export default getChatAgent
