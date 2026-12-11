import mongoose from "mongoose";

const connectDB=async()=>{
    try{
        await mongoose.connect(process.env.MONGODB_URI!);
        console.log("Db connected")
    }catch (error){
        console.log("DB Error", error);
        throw error;
    }
}

export default connectDB

