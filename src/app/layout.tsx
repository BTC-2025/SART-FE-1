import type { Metadata } from "next";
import "./globals.css";
import "../index.css";

export const metadata: Metadata = {
  title: "Kanchira Admin",
  description: "Manage Kanchira products, orders, customers, and coupons.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css"
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
