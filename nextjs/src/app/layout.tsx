import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Broiler Farming System v1.1",
  description: "Modern responsive broiler farm management and marketplace platform.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
