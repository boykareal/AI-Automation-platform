import mongoose from "mongoose";

const connectDB=async()=>{
    try{
        await mongoose.connect(process.env.mongodb_uri!)
        console.log("Db connected")
    }catch (error){
        console.log("DB Error", error)
    }
}

export default connectDB()

