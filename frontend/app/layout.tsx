import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "HostelSplit — Shared expenses, made simple",
  description: "Track shared hostel expenses, split bills fairly, and settle up with ease.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
