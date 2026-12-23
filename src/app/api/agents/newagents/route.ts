import Agent from "@/models/agent.model";
import connectDB from "@/lib/db";
import { getAuthUser } from "@/lib/helper";

export async function POST(req: Request) {
    try {
        await connectDB();

        const user = await getAuthUser();
        if (!user) {
            return Response.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { name, knowledgeBase, instructions, tools, isActive } = body;

        const trimmedName = typeof name === "string" ? name.trim() : "";
        const trimmedKnowledgeBase = typeof knowledgeBase === "string" ? knowledgeBase.trim() : "";
        const trimmedInstructions = typeof instructions === "string" ? instructions.trim() : "";
        const cleanedTools = Array.isArray(tools)
            ? tools
                  .filter((tool): tool is string => typeof tool === "string")
                  .map((tool) => tool.trim())
                  .filter(Boolean)
            : [];

        if (!trimmedName || !trimmedKnowledgeBase || !trimmedInstructions) {
            return Response.json(
                { message: "Name, knowledge base, and instructions are required" },
                { status: 400 }
            );
        }

        const agent = await Agent.create({
            userId: user._id,
            name: trimmedName,
            knowledgeBase: trimmedKnowledgeBase,
            instructions: trimmedInstructions,
            tools: cleanedTools,
            isActive: typeof isActive === "boolean" ? isActive : true,
        });

        return Response.json(
            { message: agent },
            { status: 201 }
        );
    } catch (error) {
        return Response.json(
            { message: `Something went wrong while creating agent: ${error}` },
            { status: 500 }
        );
    }
}

export async function GET() {
    try {
        await connectDB();

        const user = await getAuthUser();
        if (!user) {
            return Response.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const agents = await Agent.find({ userId: user._id }).sort({ createdAt: -1 });

        return Response.json(
            { message: agents },
            { status: 200 }
        );
    } catch (error) {
        return Response.json(
            { message: `Error occurred while fetching agents: ${error}` },
            { status: 500 }
        );
    }
}
