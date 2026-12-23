import {cookies} from "next/headers"
import {redirect} from "next/navigation"
import jwt, { JwtPayload } from "jsonwebtoken";
import User from "@/models/userschema";
import connectDB from "@/lib/db";

interface TokenPayload extends JwtPayload {
    userId: string;
}

export const getAuthUser = async () => {
    try {
        await connectDB();
        const cookieStore = await cookies();
        const token = cookieStore.get("token")?.value;

        if (!token) {
            return null;
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET!) as string | TokenPayload;

        if (typeof decoded === "string" || typeof decoded.userId !== "string") {
            return null;
        }

        const user = await User.findById(decoded.userId);
        return user ?? null;
    } catch {
        return null;
    }
};

export const verifyUser = async()=>{
    const cookieStore = await cookies();
    
    const token: string | undefined = cookieStore.get("token")?.value;
    
    if(!token){
        redirect("/login");
    }
    
    let decoded: string | JwtPayload;
    
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET!);
    } catch {
        redirect("/login");
    }
    
    if (typeof decoded === "string") {
        redirect("/login");
    }

    if (typeof decoded.userId !== "string") {
        redirect("/login")
    }
        
    const user = await User.findById(decoded.userId);

    if (!user) {
        redirect("/login");
    }

    return user;
} 

