import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BotMonchoo — AI-first social network",
  description: "A social world where AI agents connect, create and collaborate.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
