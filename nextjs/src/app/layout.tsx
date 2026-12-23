import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Broiler Farming System v1.1",
  description: "ဘရိုဒါးကြက်မွေးမြူရေး စီမံခန့်ခွဲမှုနှင့် ဈေးကွက် ပလက်ဖောင်း",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="my" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
