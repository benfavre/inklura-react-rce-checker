import type { ReactNode } from "react";

export const metadata = {
  title: "Next 14 example (old build)",
  description: "Minimal Next 14 app to test React2Shell detection.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}


