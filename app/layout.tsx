import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "localhost:5173";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const metadataBase = new URL(`${protocol}://${host}`);
  const description =
    "Sistema integral de visitas, reservas, personal, tienda y caja: React conectado con Express, Prisma, PostgreSQL y Redis.";

  return {
    metadataBase,
    title: {
      default: "Monumento Vivo",
      template: "%s · Monumento Vivo",
    },
    description,
    openGraph: {
      title: "Monumento Vivo",
      description,
      images: [{ url: new URL("/og.png", metadataBase).toString() }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Monumento Vivo",
      description,
      images: [new URL("/og.png", metadataBase).toString()],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>
        {children}
      </body>
    </html>
  );
}
