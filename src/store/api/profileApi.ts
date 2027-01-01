import { createApi } from "@reduxjs/toolkit/query/react";
import { supabaseBaseQuery } from "../baseQuery";
import { supabase, NOT_CONFIGURED } from "@/lib/supabase";

export type Address = { id: string; user_id: string; label: string; line1: string; line2?: string; city?: string; lat?: number; lng?: number; is_default: boolean };
export type Profile = { id: string; phone?: string; full_name?: string; avatar_url?: string; is_admin: boolean };

export const profileApi = createApi({
  reducerPath: "profileApi",
  baseQuery: supabaseBaseQuery,
  tagTypes: ["Profile", "Address"],
  endpoints: (builder) => ({
    getProfile: builder.query<Profile, string>({
      query: (id) => ({ type: "select", table: "profiles", match: { id }, single: true }),
      providesTags: ["Profile"],
    }),
    upsertProfile: builder.mutation<Profile, Partial<Profile>>({
      query: (values) => ({ type: "upsert", table: "profiles", values, onConflict: "id", single: true }),
      invalidatesTags: ["Profile"],
    }),
    getAddresses: builder.query<Address[], string>({
      query: (userId) => ({ type: "select", table: "addresses", match: { user_id: userId }, order: ["created_at", true] }),
      providesTags: ["Address"],
    }),
    addAddress: builder.mutation<Address, Partial<Address>>({
      query: (values) => ({ type: "insert", table: "addresses", values, single: true }),
      invalidatesTags: ["Address"],
    }),
    setDefaultAddress: builder.mutation<any, { userId: string; id: string }>({
      async queryFn({ userId, id }) {
        if (!supabase) return { error: { message: NOT_CONFIGURED } };
        const a = await supabase.from("addresses").update({ is_default: false }).eq("user_id", userId);
        if (a.error) return { error: { message: a.error.message } };
        const b = await supabase.from("addresses").update({ is_default: true }).eq("id", id);
        return b.error ? { error: { message: b.error.message } } : { data: true };
      },
      invalidatesTags: ["Address"],
    }),
    removeAddress: builder.mutation<any, string>({
      query: (id) => ({ type: "delete", table: "addresses", match: { id } }),
      invalidatesTags: ["Address"],
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpsertProfileMutation,
  useGetAddressesQuery,
  useAddAddressMutation,
  useRemoveAddressMutation,
  useSetDefaultAddressMutation,
} = profileApi;
