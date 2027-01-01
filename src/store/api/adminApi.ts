import { createApi } from "@reduxjs/toolkit/query/react";
import { adminBaseQuery } from "../adminBaseQuery";
import type { Order } from "./ordersApi";

export type DiscountCode = {
  id: string; code: string; kind: string; amount: number; min_subtotal?: number;
  max_uses?: number; used_count: number; is_active: boolean; expires_at?: string;
};
export type AdminReview = { id: string; product_id: string; user_id: string; rating: number; comment?: string; created_at: string; products?: { name: string } };

// Every endpoint here goes through the service-role admin proxy (see
// /api/admin/db) rather than the anon Supabase client, since the owner panel's
// login is a static cookie with no Supabase auth session for RLS to check.
export const adminApi = createApi({
  reducerPath: "adminApi",
  baseQuery: adminBaseQuery,
  tagTypes: ["AdminProduct", "AdminCategory", "AdminOffer", "AdminDiscount", "AdminOrder", "AdminReview", "AdminNotification"],
  endpoints: (builder) => ({
    // Full, unfiltered lists (including inactive rows) for the owner panel —
    // the customer-facing catalogApi queries are RLS-scoped to active rows only.
    getAllProducts: builder.query<any[], void>({
      query: () => ({ type: "select", table: "products", order: ["sort_order", true] }),
      providesTags: ["AdminProduct"],
    }),
    getAllCategories: builder.query<any[], void>({
      query: () => ({ type: "select", table: "categories", order: ["sort_order", true] }),
      providesTags: ["AdminCategory"],
    }),
    getAllOffers: builder.query<any[], void>({
      query: () => ({ type: "select", table: "offers", order: ["sort_order", true] }),
      providesTags: ["AdminOffer"],
    }),
    upsertProduct: builder.mutation<any, any>({
      query: (values) => ({ type: "upsert", table: "products", values, onConflict: "id", single: true }),
      invalidatesTags: ["AdminProduct"],
    }),
    deleteProduct: builder.mutation<any, string>({
      query: (id) => ({ type: "delete", table: "products", match: { id } }),
      invalidatesTags: ["AdminProduct"],
    }),
    upsertCategory: builder.mutation<any, any>({
      query: (values) => ({ type: "upsert", table: "categories", values, onConflict: "id", single: true }),
      invalidatesTags: ["AdminCategory"],
    }),
    deleteCategory: builder.mutation<any, string>({
      query: (id) => ({ type: "delete", table: "categories", match: { id } }),
      invalidatesTags: ["AdminCategory"],
    }),
    upsertOffer: builder.mutation<any, any>({
      query: (values) => ({ type: "upsert", table: "offers", values, onConflict: "id", single: true }),
      invalidatesTags: ["AdminOffer"],
    }),
    deleteOffer: builder.mutation<any, string>({
      query: (id) => ({ type: "delete", table: "offers", match: { id } }),
      invalidatesTags: ["AdminOffer"],
    }),
    getDiscounts: builder.query<DiscountCode[], void>({
      query: () => ({ type: "select", table: "discount_codes", order: ["created_at", false] }),
      providesTags: ["AdminDiscount"],
    }),
    upsertDiscount: builder.mutation<any, any>({
      query: (values) => ({ type: "upsert", table: "discount_codes", values, onConflict: "id", single: true }),
      invalidatesTags: ["AdminDiscount"],
    }),
    deleteDiscount: builder.mutation<any, string>({
      query: (id) => ({ type: "delete", table: "discount_codes", match: { id } }),
      invalidatesTags: ["AdminDiscount"],
    }),

    // Orders — full table, every status, bypassing RLS.
    getAllOrders: builder.query<Order[], void>({
      query: () => ({ type: "select", table: "orders", order: ["created_at", false] }),
      providesTags: ["AdminOrder"],
    }),
    updateOrderStatus: builder.mutation<any, { id: string; status: string }>({
      query: ({ id, status }) => ({ type: "update", table: "orders", match: { id }, values: { status, updated_at: new Date().toISOString() } }),
      invalidatesTags: ["AdminOrder", "AdminNotification"],
    }),

    // Reviews moderation.
    getAllReviews: builder.query<AdminReview[], void>({
      query: () => ({ type: "select", table: "reviews", columns: "*, products(name)", order: ["created_at", false] }),
      providesTags: ["AdminReview"],
    }),
    deleteReview: builder.mutation<any, string>({
      query: (id) => ({ type: "delete", table: "reviews", match: { id } }),
      invalidatesTags: ["AdminReview"],
    }),

    // Broadcast notification — insert bypasses RLS's is_admin() check.
    sendBroadcast: builder.mutation<any, { title: string; body?: string; url?: string }>({
      query: (values) => ({ type: "insert", table: "notifications", values: { ...values, user_id: null }, single: true }),
      invalidatesTags: ["AdminNotification"],
    }),
  }),
});

export const {
  useGetAllProductsQuery, useGetAllCategoriesQuery, useGetAllOffersQuery,
  useUpsertProductMutation, useDeleteProductMutation,
  useUpsertCategoryMutation, useDeleteCategoryMutation,
  useUpsertOfferMutation, useDeleteOfferMutation,
  useGetDiscountsQuery, useUpsertDiscountMutation, useDeleteDiscountMutation,
  useGetAllOrdersQuery, useUpdateOrderStatusMutation,
  useGetAllReviewsQuery, useDeleteReviewMutation,
  useSendBroadcastMutation,
} = adminApi;
