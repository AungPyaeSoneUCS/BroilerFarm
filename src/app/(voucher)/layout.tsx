import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ကုန်ကျစရိတ် ဘောက်ချာ | Broiler Farming System",
};

/** Standalone printable voucher layout: no dashboard chrome, exactly as in estimation-voucher.jsp. */
export default function VoucherLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="my" data-lang="my">
      <body>{children}</body>
    </html>
  );
}
