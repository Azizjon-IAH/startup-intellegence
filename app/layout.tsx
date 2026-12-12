import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Infinity Axis Holding Ltd — Ideas with purpose",
  description: "Infinity Axis Holding Ltd is a Tashkent-based company developing projects across games, EDC, leather goods, NFC/RFID security and new ventures.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
