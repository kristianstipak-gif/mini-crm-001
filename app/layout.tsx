import type { Metadata } from "next";
import "./globals.css";
import CookieNotice from "../components/CookieNotice";

export const metadata: Metadata = {
  title: "Mini CRM 001",
  description: "Přehledný systém pro správu poptávek a zákazníků.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="cs"><body><CookieNotice />{children}</body></html>;
}
