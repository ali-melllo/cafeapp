"use client";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { useGetCartQuery } from "@/store/api/basketApi";
import BottomNav from "./BottomNav";
import Header from "./Header";
import NavProgress from "./NavProgress";
import ThemeColorSync from "./ThemeColorSync";
import Pwa from "./Pwa";
import { MorphProvider } from "@/lib/morph";

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { session } = useAuth();
  const { data: cart } = useGetCartQuery(session?.user?.id ?? "", { skip: !session?.user?.id });
  const basketCount = cart?.reduce((n, i) => n + i.quantity, 0) ?? 0;

  // The owner panel has its own OwnerShell (sidebar) — don't double-wrap it
  // with the customer-facing header/bottom nav/intro.
  const isOwnerRoute = pathname?.startsWith("/owner");
  if (isOwnerRoute) return <>{children}</>;

  return (
    <MorphProvider>
      <NavProgress />
      <ThemeColorSync />
      <Header />
      <main className="max-w-md mx-auto pb-28 min-h-dvh">{children}</main>
      <BottomNav basketCount={basketCount} />
      <Pwa />
    </MorphProvider>
  );
}
