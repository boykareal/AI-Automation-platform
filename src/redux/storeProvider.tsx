"use client";

import { Provider, useDispatch } from "react-redux";
import { useEffect } from "react";
import { store } from "@/redux/store";
import { setUserData } from "@/redux/userSlice";

function AuthInitializer({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: any;
}) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (initialUser) {
      dispatch(setUserData(initialUser));
    }
  }, [initialUser, dispatch]);

  return <>{children}</>;
}

export default function StoreProvider({
  children,
  initialUser,
}: {
  children: React.ReactNode;
  initialUser: any;
}) {
  return (
    <Provider store={store}>
      <AuthInitializer initialUser={initialUser}>{children}</AuthInitializer>
    </Provider>
  );
}
