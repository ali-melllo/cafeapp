import { createApi } from "@reduxjs/toolkit/query/react";
import { supabaseBaseQuery } from "../baseQuery";

export type Category = { id: string; slug: string; name: string; name_fa?: string; icon?: string; image_url?: string; sort_order: number; is_active: boolean };
export type Product = {
  id: string; slug: string; name: string; description?: string; image_url?: string; gallery: string[];
  price: number; compare_at_price?: number; tags: string[]; options: { name: string; choices: { label: string; delta: number }[] }[];
  rating: number; rating_count: number; is_featured: boolean; is_ai_pick: boolean; is_active: boolean; category_id?: string;
};
export type Offer = { id: string; title: string; subtitle?: string; image_url?: string; cta_label?: string; product_id?: string; discount_code?: string; is_active: boolean; sort_order: number };
export type Review = { id: string; product_id: string; user_id: string; rating: number; comment?: string; created_at: string };

export const catalogApi = createApi({
  reducerPath: "catalogApi",
  baseQuery: supabaseBaseQuery,
  tagTypes: ["Category", "Product", "Offer", "Review"],
  endpoints: (builder) => ({
    getCategories: builder.query<Category[], void>({
      query: () => ({ type: "select", table: "categories", match: { is_active: true }, order: ["sort_order", true] }),
      providesTags: ["Category"],
    }),
    getProducts: builder.query<Product[], { categorySlug?: string; featured?: boolean } | void>({
      query: () => ({ type: "select", table: "products", match: { is_active: true }, order: ["sort_order", true] }),
      transformResponse: (data: Product[], _m, arg) => {
        if (!arg) return data;
        return data;
      },
      providesTags: ["Product"],
    }),
    // Accepts either a slug ("latte") or a UUID id, so links built from either
    // field (offers link by product_id, cards link by slug) both resolve.
    // A bare `id.eq.<non-uuid>` would throw a Postgres type error, so only
    // include the id branch when the value actually looks like a UUID.
    getProduct: builder.query<Product, string>({
      query: (idOrSlug) => {
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
        return { type: "select", table: "products", or: isUuid ? `slug.eq.${idOrSlug},id.eq.${idOrSlug}` : `slug.eq.${idOrSlug}`, single: true };
      },
      providesTags: (r, e, idOrSlug) => [{ type: "Product", id: idOrSlug }],
    }),
    getOffers: builder.query<Offer[], void>({
      query: () => ({ type: "select", table: "offers", match: { is_active: true }, order: ["sort_order", true] }),
      providesTags: ["Offer"],
    }),
    getReviews: builder.query<Review[], string>({
      query: (productId) => ({ type: "select", table: "reviews", match: { product_id: productId }, order: ["created_at", false] }),
      providesTags: (r, e, productId) => [{ type: "Review", id: productId }],
    }),
    addReview: builder.mutation<Review, { product_id: string; user_id: string; rating: number; comment?: string }>({
      query: (values) => ({ type: "insert", table: "reviews", values, single: true }),
      invalidatesTags: (r, e, arg) => [{ type: "Review", id: arg.product_id }, "Product"],
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetProductsQuery,
  useGetProductQuery,
  useGetOffersQuery,
  useGetReviewsQuery,
  useAddReviewMutation,
} = catalogApi;
