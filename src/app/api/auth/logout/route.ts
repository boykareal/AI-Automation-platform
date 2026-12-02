import { NextResponse } from "next/server";

export async function POST() {
    try {
        const response = NextResponse.json(
            { message: "Logged out successfully" },
            { status: 200 },
        );
        
        response.cookies.delete("token");
        
        return response;
    } catch (error) {
        return Response.json(
            {message: `Error occured while logging out user ${error}`},
            {status: 500}
        )
    }
}
