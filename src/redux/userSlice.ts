import { createSlice } from "@reduxjs/toolkit";
import { Types } from "mongoose";

export interface IUserClient{
  _id: Types.ObjectId;
  firebaseUid: string;
  email: string;
  name: string;
  profilePicture: string;
  createdAt: Date;
  updatedAt: Date;
  __v: number;
}

export interface UserState {
  userData: IUserClient | null;
}

const initialState: UserState = {
    userData:null
};

export const userSlice = createSlice({
  name: "user",
  initialState: {
    userData: null,
  },
  reducers: {

    setUserData:(state,action)=>{
        state.userData = action.payload
    }
  },
});

// Action creators are generated for each case reducer function
export const { setUserData } = userSlice.actions;

export default userSlice.reducer;
