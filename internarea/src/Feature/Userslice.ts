import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface AppUser {
  name?: string;
  email?: string;
  photo?: string;
}

type UserState = {
  user: AppUser | null;
};

const initialState: UserState = {
  user: null,
};

const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<AppUser | null>) => {
      state.user = action.payload;
    },
  },
});

export const { setUser } = userSlice.actions;
export const selectuser = (state: { user: UserState }) => state.user.user;
export default userSlice.reducer;
