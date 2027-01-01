"use client";
import { t as tr } from "@/lib/i18n";
import { Heart } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth";
import { useIsLikedQuery, useLikeMutation, useUnlikeMutation } from "@/store/api/likesApi";
import { useRouter } from "next/navigation";

export default function LikeButton({ productId, size = 16, className = "" }: { productId: string; size?: number; className?: string }) {
  const { session } = useAuth();
  const uid = session?.user?.id ?? "";
  const { data: liked } = useIsLikedQuery({ userId: uid, productId }, { skip: !uid });
  const [like] = useLikeMutation();
  const [unlike] = useUnlikeMutation();
  const router = useRouter();

  return (
    <motion.button
      whileTap={{ scale: 0.75 }}
      onClick={(e) => {
        e.preventDefault(); e.stopPropagation();
        if (!uid) { router.push("/login"); return; }
        liked ? unlike({ user_id: uid, product_id: productId }) : like({ user_id: uid, product_id: productId });
      }}
      className={className}
      aria-label={tr("علاقه‌مندی")}
    >
      <motion.span animate={liked ? { scale: [1, 1.35, 1] } : {}} transition={{ duration: 0.35 }}>
        <Heart size={size} fill={liked ? "#ef4444" : "none"} color={liked ? "#ef4444" : "var(--muted)"} />
      </motion.span>
    </motion.button>
  );
}
