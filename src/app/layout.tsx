import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Heptalink ERP",
  description: "Heptalink ERP System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="tr" suppressHydrationWarning>
      <body className="bg-slate-100">
        {children}
      </body>
    </html>
  );
}
