import { createApi } from "@reduxjs/toolkit/query/react";
import { supabaseBaseQuery } from "../baseQuery";
import { supabase, NOT_CONFIGURED } from "@/lib/supabase";

export type CartItem = {
  id: string; user_id: string; product_id: string; quantity: number;
  selected_options: Record<string, string>; unit_price: number;
  product?: { name: string; image_url?: string; slug?: string };
};

export type AddToCartArg = {
  user_id: string; product_id: string; quantity?: number;
  selected_options?: Record<string, string>; unit_price: number;
  product?: { name: string; image_url?: string; slug?: string }; // display info for the optimistic row
};

const stable = (o: Record<string, string> = {}) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));

export const basketApi = createApi({
  reducerPath: "basketApi",
  baseQuery: supabaseBaseQuery,
  tagTypes: ["Cart"],
  endpoints: (builder) => ({
    getCart: builder.query<CartItem[], string>({
      query: (userId) => ({
        type: "select", table: "cart_items", match: { user_id: userId }, order: ["created_at", true],
        columns: "*, product:products(name, image_url, slug)",
      }),
      providesTags: ["Cart"],
    }),

    // No ON CONFLICT: look for the same product+options line first, then bump or insert.
    // Works regardless of which unique constraint the database happens to have.
    addToCart: builder.mutation<unknown, AddToCartArg>({
      async queryFn(arg) {
        if (!supabase) return { error: { message: NOT_CONFIGURED } };
        const qty = arg.quantity ?? 1;
        const opts = arg.selected_options ?? {};
        const { data: rows, error: selErr } = await supabase
          .from("cart_items").select("id, quantity, selected_options")
          .eq("user_id", arg.user_id).eq("product_id", arg.product_id);
        if (selErr) return { error: { message: selErr.message } };
        const same = rows?.find((r) => stable(r.selected_options) === stable(opts));
        if (same) {
          const { error } = await supabase.from("cart_items").update({ quantity: same.quantity + qty }).eq("id", same.id);
          return error ? { error: { message: error.message } } : { data: true };
        }
        const { error } = await supabase.from("cart_items").insert({
          user_id: arg.user_id, product_id: arg.product_id, quantity: qty, selected_options: opts, unit_price: arg.unit_price,
        });
        return error ? { error: { message: error.message } } : { data: true };
      },
      // Optimistic: the badge and basket update instantly, then the refetch confirms.
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const patch = dispatch(basketApi.util.updateQueryData("getCart", arg.user_id, (draft) => {
          const qty = arg.quantity ?? 1;
          const same = draft.find((i) => i.product_id === arg.product_id && stable(i.selected_options) === stable(arg.selected_options ?? {}));
          if (same) same.quantity += qty;
          else draft.push({ id: `tmp-${Date.now()}`, user_id: arg.user_id, product_id: arg.product_id, quantity: qty,
            selected_options: arg.selected_options ?? {}, unit_price: arg.unit_price, product: arg.product });
        }));
        try { await queryFulfilled; } catch { patch.undo(); }
      },
      invalidatesTags: ["Cart"],
    }),

    updateQuantity: builder.mutation<any, { id: string; quantity: number; user_id: string }>({
      query: ({ id, quantity }) => ({ type: "update", table: "cart_items", match: { id }, values: { quantity } }),
      async onQueryStarted({ id, quantity, user_id }, { dispatch, queryFulfilled }) {
        const patch = dispatch(basketApi.util.updateQueryData("getCart", user_id, (d) => { const i = d.find((x) => x.id === id); if (i) i.quantity = quantity; }));
        try { await queryFulfilled; } catch { patch.undo(); }
      },
      invalidatesTags: ["Cart"],
    }),
    removeFromCart: builder.mutation<any, { id: string; user_id: string }>({
      query: ({ id }) => ({ type: "delete", table: "cart_items", match: { id } }),
      async onQueryStarted({ id, user_id }, { dispatch, queryFulfilled }) {
        const patch = dispatch(basketApi.util.updateQueryData("getCart", user_id, (d) => d.filter((x) => x.id !== id)));
        try { await queryFulfilled; } catch { patch.undo(); }
      },
      invalidatesTags: ["Cart"],
    }),
    clearCart: builder.mutation<any, string>({
      query: (userId) => ({ type: "delete", table: "cart_items", match: { user_id: userId } }),
      invalidatesTags: ["Cart"],
    }),
  }),
});

export const {
  useGetCartQuery,
  useAddToCartMutation,
  useUpdateQuantityMutation,
  useRemoveFromCartMutation,
  useClearCartMutation,
} = basketApi;
