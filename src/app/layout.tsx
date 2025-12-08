import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inklura | Scanner React2Shell",
  description:
    "Vérifiez si une URL Next.js/React est vulnérable à React2Shell (CVE-2025-55182) avec un scan actif sécurisé.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
