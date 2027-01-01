import { createApi } from "@reduxjs/toolkit/query/react";
import { supabaseBaseQuery } from "../baseQuery";

export type Notification = { id: string; user_id?: string; title: string; body?: string; url?: string; read: boolean; created_at: string };

// Customer-facing read/mark-read only — RLS already scopes rows to the
// signed-in user plus broadcasts (user_id is null). Sending a broadcast
// requires is_admin() and lives in adminApi's service-role proxy instead.
export const notificationsApi = createApi({
  reducerPath: "notificationsApi",
  baseQuery: supabaseBaseQuery,
  tagTypes: ["Notification"],
  endpoints: (builder) => ({
    getNotifications: builder.query<Notification[], string>({
      query: () => ({ type: "select", table: "notifications", order: ["created_at", false] }),
      providesTags: ["Notification"],
    }),
    markRead: builder.mutation<any, string>({
      query: (id) => ({ type: "update", table: "notifications", match: { id }, values: { read: true } }),
      invalidatesTags: ["Notification"],
    }),
  }),
});

export const { useGetNotificationsQuery, useMarkReadMutation } = notificationsApi;
