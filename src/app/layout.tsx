import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Readex_Pro } from "next/font/google";
import { Providers } from "@/store/Providers";
import Shell from "@/components/Shell";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";

// Latin first, Persian second. No synthetic fallback on the Latin face, or it would swallow Persian glyphs.
const latin = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-latin", display: "swap", adjustFontFallback: false });
const persian = Readex_Pro({ subsets: ["arabic"], variable: "--font-persian", display: "swap" });

export const metadata: Metadata = {
  title: { default: "بروو | کافه و رستوران", template: "%s · بروو" },
  description: "سفارش قهوه، شیرینی و غذای مورد علاقه‌تان — ارسال، تحویل حضوری، تخفیف‌ها و امتیاز وفاداری.",
  manifest: "/manifest.webmanifest",
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Brew", statusBarStyle: "default" },
  openGraph: { title: "بروو | کافه و رستوران", description: "قهوه‌ی تو، به سبک خودت.", type: "website" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#16a34a" },
    { media: "(prefers-color-scheme: dark)", color: "#121210" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="ltr" suppressHydrationWarning className={`${latin.variable} ${persian.variable}`}>
      <body>
        <Providers>
          <Shell>{children}</Shell>
          <PwaRegister />
        </Providers>
      </body>
    </html>
  );
}
