import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI UX Critic",
  description: "AI-powered UX analysis and critique tool",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

