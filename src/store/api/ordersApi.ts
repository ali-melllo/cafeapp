import { createApi } from "@reduxjs/toolkit/query/react";
import { supabaseBaseQuery } from "../baseQuery";

export type Order = {
  id: string; user_id: string; status: string; address_id?: string;
  items: any[]; subtotal: number; discount_code?: string; discount_amount: number;
  delivery_fee: number; total: number; note?: string; created_at: string;
};

// Customer-facing order endpoints only — RLS-bound (anon client). Admin-wide
// order listing/status updates live in adminApi (service-role proxy), since
// the owner panel's RLS can't key off a real auth.uid().
export const ordersApi = createApi({
  reducerPath: "ordersApi",
  baseQuery: supabaseBaseQuery,
  tagTypes: ["Order"],
  endpoints: (builder) => ({
    getMyOrders: builder.query<Order[], string>({
      query: (userId) => ({ type: "select", table: "orders", match: { user_id: userId }, order: ["created_at", false] }),
      providesTags: ["Order"],
    }),
    placeOrder: builder.mutation<Order, Partial<Order>>({
      query: (values) => ({ type: "insert", table: "orders", values, single: true }),
      invalidatesTags: ["Order"],
    }),
    validateDiscountCode: builder.mutation<any, string>({
      query: (code) => ({ type: "select", table: "discount_codes", match: { code, is_active: true }, single: true }),
    }),
  }),
});

export const {
  useGetMyOrdersQuery,
  usePlaceOrderMutation,
  useValidateDiscountCodeMutation,
} = ordersApi;
