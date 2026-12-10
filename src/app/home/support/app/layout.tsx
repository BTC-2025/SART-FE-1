import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SART Support Center",
  description: "24/7 roadside, booking and cargo support with the SART AI Co-Pilot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
