import type { Metadata, Viewport } from "next";
import "./globals.css";
import Loader from "@/components/Loader";

export const metadata: Metadata = {
  title: "Read Between the Lines",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // the Mode Switch scene sets data-theme on <html> at runtime
    <html lang="en" suppressHydrationWarning>
      <body>
        <Loader />
        {children}
      </body>
    </html>
  );
}
