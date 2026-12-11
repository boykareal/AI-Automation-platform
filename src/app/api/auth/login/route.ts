import User, {IUser} from "@/models/userschema"
import {app} from "../../../../lib/firebase.config"
import { getAuth } from "firebase-admin/auth"
import jwt from "jsonwebtoken"
import { NextResponse } from "next/server"
import { HydratedDocument } from "mongoose"
import connectDB from "../../../../lib/db";

export async function POST(req: Request){
    try {
        await connectDB();
        const {token} = await req.json()
        if(!token){
            return Response.json(
                {message: "Token is required"},
                {status: 400}
            )
        }

        const decoded = await getAuth(app).verifyIdToken(token)
        type Userdocument = HydratedDocument<IUser>

        const user: Userdocument | null = await User.findOneAndUpdate(
          { firebaseUid: decoded.uid },
          {
            $set: {
              name: decoded.name,
              email: decoded.email,
              profilePicture: decoded.picture,
            },
            $setOnInsert: {
              firebaseUid: decoded.uid,
            },
          },
          { upsert: true, returnDocument: "after" },
        );

        const jwttoken = jwt.sign({userId: user!._id}, process.env.JWT_SECRET!,{expiresIn:"7d"});

        const response = NextResponse.json(
            {message: "Login successful",
              user:user
            },
            {status: 200}
        );

        response.cookies.set("token", jwttoken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: 60 * 60 * 24 * 7,
        });

        return response
        
    } catch (error) {
        return Response.json(
            {message:`login error ${error}`},
            {status:500}
        )
    }
}