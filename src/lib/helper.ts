import {cookies} from "next/headers"
import {redirect} from "next/navigation"
import jwt, { JwtPayload } from "jsonwebtoken";
import User from "@/models/userschema";
export const verifyUser = async()=>{
    interface TokenPayload extends JwtPayload {
        userId: string;
    }
    
    const cookieStore = await cookies();
    
    const token: string | undefined = cookieStore.get("token")?.value!;
    
    if(!token){
        redirect("/login");
    }
    
    let decoded: string | JwtPayload;
    
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET!);
    } catch (error) {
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

