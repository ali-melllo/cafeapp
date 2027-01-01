import { configureStore } from "@reduxjs/toolkit";
import { catalogApi } from "./api/catalogApi";
import { basketApi } from "./api/basketApi";
import { ordersApi } from "./api/ordersApi";
import { profileApi } from "./api/profileApi";
import { notificationsApi } from "./api/notificationsApi";
import { adminApi } from "./api/adminApi";
import { likesApi } from "./api/likesApi";

export const store = configureStore({
  reducer: {
    [catalogApi.reducerPath]: catalogApi.reducer,
    [basketApi.reducerPath]: basketApi.reducer,
    [ordersApi.reducerPath]: ordersApi.reducer,
    [profileApi.reducerPath]: profileApi.reducer,
    [notificationsApi.reducerPath]: notificationsApi.reducer,
    [adminApi.reducerPath]: adminApi.reducer,
    [likesApi.reducerPath]: likesApi.reducer,
  },
  middleware: (gDM) =>
    gDM().concat(
      catalogApi.middleware,
      basketApi.middleware,
      ordersApi.middleware,
      profileApi.middleware,
      notificationsApi.middleware,
      adminApi.middleware,
      likesApi.middleware
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
