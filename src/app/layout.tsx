import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Tamil } from "next/font/google";
import "./globals.css";

const latin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--latin" });
const tamil = Anek_Tamil({ subsets: ["tamil"], variable: "--tamil", preload: false });
const devanagari = Anek_Devanagari({ subsets: ["devanagari"], variable: "--devanagari", preload: false });

export const metadata: Metadata = {
  title: "Stop Procrastinating",
  description: "Take a photo of the bill or notice you've been avoiding. Hear what it says and get the reply or reminder ready.",
};
export const viewport: Viewport = { themeColor: "#012db2" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${latin.variable} ${tamil.variable} ${devanagari.variable}`}>
      <body>{children}</body>
    </html>
  );
}
