import type { Metadata, Viewport } from "next";
import { Noto_Sans, Noto_Sans_Oriya, Noto_Serif, Noto_Serif_Oriya } from "next/font/google";
import "./globals.css";

const sans = Noto_Sans({ variable: "--font-noto-sans", subsets: ["latin"], weight: ["400", "500", "600", "700"] });
const oriya = Noto_Sans_Oriya({ variable: "--font-noto-oriya", subsets: ["oriya"], weight: ["400", "500", "600", "700"] });
const serif = Noto_Serif({ variable: "--font-noto-serif", subsets: ["latin"], weight: ["600", "700"] });
const serifOriya = Noto_Serif_Oriya({ variable: "--font-noto-serif-oriya", subsets: ["oriya"], weight: ["600", "700"] });

export const metadata: Metadata = {
  title: { default: "ପ୍ରଜାମତ | Prajamata – Odia News & E-Paper", template: "%s | ପ୍ରଜାମତ Prajamata" },
  description: "Prajamata (ପ୍ରଜାମତ) – latest Odia news from Odisha, India and the world, and the daily e-paper.",
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = { themeColor: "#c8102e" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="or" className={`${sans.variable} ${oriya.variable} ${serif.variable} ${serifOriya.variable} h-full`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
