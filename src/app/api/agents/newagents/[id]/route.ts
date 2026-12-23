import mongoose from "mongoose";
import Agent from "@/models/agent.model";
import connectDB from "@/lib/db";
import { getAuthUser } from "@/lib/helper";

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const user = await getAuthUser();
        if (!user) {
            return Response.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return Response.json(
                { message: "Invalid agent id" },
                { status: 400 }
            );
        }

        const agent = await Agent.findOne({ _id: id, userId: user._id });
        if (!agent) {
            return Response.json(
                { message: "Agent not found" },
                { status: 404 }
            );
        }

        return Response.json(
            { message: agent },
            { status: 200 }
        );
    } catch (error) {
        return Response.json(
            { message: `Error occurred while fetching agent: ${error}` },
            { status: 500 }
        );
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const user = await getAuthUser();
        if (!user) {
            return Response.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return Response.json(
                { message: "Invalid agent id" },
                { status: 400 }
            );
        }

        const body = await req.json();
        const { isActive } = body;

        if (typeof isActive !== "boolean") {
            return Response.json(
                { message: "isActive must be a boolean" },
                { status: 400 }
            );
        }

        const agent = await Agent.findOneAndUpdate(
            { _id: id, userId: user._id },
            { $set: { isActive } },
            { returnDocument: "after" }
        );

        if (!agent) {
            return Response.json(
                { message: "Agent not found" },
                { status: 404 }
            );
        }

        return Response.json(
            { message: agent },
            { status: 200 }
        );
    } catch (error) {
        return Response.json(
            { message: `Error occurred while updating agent: ${error}` },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();

        const user = await getAuthUser();
        if (!user) {
            return Response.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const { id } = await params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return Response.json(
                { message: "Invalid agent id" },
                { status: 400 }
            );
        }

        const agent = await Agent.findOneAndDelete({ _id: id, userId: user._id });
        if (!agent) {
            return Response.json(
                { message: "Agent not found" },
                { status: 404 }
            );
        }

        return Response.json(
            { message: agent },
            { status: 200 }
        );
    } catch (error) {
        return Response.json(
            { message: `Error occurred while deleting agent: ${error}` },
            { status: 500 }
        );
    }
}
