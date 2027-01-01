import { createApi } from "@reduxjs/toolkit/query/react";
import { supabaseBaseQuery } from "../baseQuery";
import type { Product } from "./catalogApi";

export type Like = { id: string; user_id: string; product_id: string; created_at: string; product?: Product };

export const likesApi = createApi({
  reducerPath: "likesApi",
  baseQuery: supabaseBaseQuery,
  tagTypes: ["Like"],
  endpoints: (builder) => ({
    getLikes: builder.query<Like[], string>({
      query: (userId) => ({
        type: "select", table: "liked_products", match: { user_id: userId }, order: ["created_at", false],
        columns: "*, product:products(*)",
      }),
      providesTags: ["Like"],
    }),
    isLiked: builder.query<boolean, { userId: string; productId: string }>({
      query: ({ userId, productId }) => ({ type: "select", table: "liked_products", match: { user_id: userId, product_id: productId }, single: true }),
      transformResponse: (data) => Boolean(data),
      providesTags: (r, e, arg) => [{ type: "Like", id: arg.productId }],
    }),
    like: builder.mutation<any, { user_id: string; product_id: string }>({
      query: (values) => ({ type: "insert", table: "liked_products", values, single: true }),
      invalidatesTags: (r, e, arg) => ["Like", { type: "Like", id: arg.product_id }],
    }),
    unlike: builder.mutation<any, { user_id: string; product_id: string }>({
      query: ({ user_id, product_id }) => ({ type: "delete", table: "liked_products", match: { user_id, product_id } }),
      invalidatesTags: (r, e, arg) => ["Like", { type: "Like", id: arg.product_id }],
    }),
  }),
});

export const { useGetLikesQuery, useIsLikedQuery, useLikeMutation, useUnlikeMutation } = likesApi;
