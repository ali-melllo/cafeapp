import { t as tr } from "@/lib/i18n";
import { Home, Grid2x2, ShoppingBasket, Wallet, User } from "lucide-react";

export const NAV = [
  { href: "/", label: tr("خانه"), icon: Home },
  { href: "/categories", label: tr("منو"), icon: Grid2x2 },
  { href: "/basket", label: tr("سبد خرید"), icon: ShoppingBasket },
  { href: "/wallet", label: tr("کیف پول"), icon: Wallet },
  { href: "/profile", label: tr("حساب من"), icon: User },
] as const;
