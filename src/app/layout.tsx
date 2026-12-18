import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "AguaYa · Agua por cisterna",
  description: "Pide agua potable por camión cisterna con pago adelantado y entrega ordenada por cercanía.",
  applicationName: "AguaYa",
};

export const viewport: Viewport = {
  themeColor: "#0f2752",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-PE" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans text-slate-900">{children}</body>
    </html>
  );
}
