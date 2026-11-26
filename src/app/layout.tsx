import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "GIFT Blood Donors Society", template: "%s | GBDS" },
  description:
    "Request blood for a patient, register as a donor, and see how many donors of each blood group are ready at GIFT University.",
  icons: { icon: "/gbds-mark.png" },
};

export const viewport: Viewport = { themeColor: "#b3122e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
