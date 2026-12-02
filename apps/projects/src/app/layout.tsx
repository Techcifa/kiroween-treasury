import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Crypt Keeper — Project Funds",
  description: "Community project funds tracker — Kiroween 2026",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
