import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface IUserClient {
  _id: string;
  firebaseUid: string;
  email: string;
  name: string;
  profilePicture: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface UserState {
  userData: IUserClient | null;
}

const initialState: UserState = {
  userData: null,
};

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUserData: (state, action: PayloadAction<IUserClient>) => {
      state.userData = action.payload;
    },

    clearUserData: (state) => {
      state.userData = null;
    },
  },
});

export const { setUserData, clearUserData } = userSlice.actions;

export default userSlice.reducer;
