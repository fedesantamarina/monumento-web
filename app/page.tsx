import type { Metadata } from "next";
import { MonumentoApp } from "./monumento-app";

export const metadata: Metadata = {
  title: "Monumento Vivo — TP integrado",
  description:
    "Frontend React conectado con la API Express, Prisma, PostgreSQL y Redis del curso de backend.",
};

export default function Home() {
  return <MonumentoApp />;
}
