import mongoose, {Types} from "mongoose";


export interface IUser{
    _id:Types.ObjectId,
    firebaseUid: string,
    name: string,
    email: string,
    profilePicture:string
}

const userSchema = new mongoose.Schema({
    firebaseUid:{
        type:String,
        required: true,
        unique:true
    },
    name:{
        type:String,
        required:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        lowercase:true,
        trim:true
    },
    profilePicture:{
        type:String,
        default:""
    }
},{timestamps:true})

const User = mongoose.models.User || mongoose.model("User", userSchema);
export default User