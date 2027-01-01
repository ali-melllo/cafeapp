"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { Beef, CakeSlice, Coffee, Croissant, CupSoda, IceCreamCone, Pizza, Salad, Sandwich, UtensilsCrossed } from "lucide-react";
import { useGetCategoriesQuery } from "@/store/api/catalogApi";

// icon + colour picked from the category's name or slug
const LOOKS: [RegExp, typeof Coffee, string][] = [
  [/ice|بستنی/i, IceCreamCone, "#ec4899"],
  [/coffee|espresso|latte|hot|قهوه|گرم/i, Coffee, "#b7791f"],
  [/drink|juice|cold|tea|shake|نوشیدنی|سرد|چای|شیک/i, CupSoda, "#0ea5e9"],
  [/cake|dessert|sweet|کیک|دسر|شیرین/i, CakeSlice, "#f43f5e"],
  [/bakery|pastry|breakfast|صبحانه|شیرینی/i, Croissant, "#f59e0b"],
  [/salad|vegan|سالاد|گیاهی/i, Salad, "#22c55e"],
  [/pizza|پیتزا/i, Pizza, "#ef4444"],
  [/sandwich|burger|ساندویچ|برگر/i, Sandwich, "#f97316"],
  [/steak|meat|grill|استیک|کباب/i, Beef, "#dc2626"],
];

export default function CategoryPills() {
  const { data: categories } = useGetCategoriesQuery();
  const path = usePathname();
  return (
    <div className="flex flex-wrap justify-center gap-2 py-1">
      {categories?.map((c, idx) => {
        const [, Icon, color] = LOOKS.find(([re]) => re.test(`${c.slug} ${c.name}`)) ?? [null, UtensilsCrossed, "#10b981"];
        const on = path === `/categories/${c.slug}`;
        return (
          <motion.div key={c.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.05, type: "spring" }} whileTap={{ scale: 0.92 }}>
            <Link href={`/categories/${c.slug}`} className="flex items-center gap-1.5 whitespace-nowrap rounded-2xl border px-3 py-2 text-xs font-semibold backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,.18),0_8px_20px_-16px_rgba(0,0,0,.6)]"
              style={{ borderColor: on ? color + "99" : "color-mix(in srgb, var(--text) 10%, transparent)", background: on ? color + "26" : "color-mix(in srgb, var(--card) 45%, transparent)", color: "var(--text)" }}>
              <Icon size={15} strokeWidth={1.8} style={{ color }} />
              {c.name}
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}
