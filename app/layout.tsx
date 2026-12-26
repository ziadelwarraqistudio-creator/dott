import type { Metadata } from "next";
import localFont from "next/font/local";
import { LanguageProvider } from "./i18n/language-provider";
import "./globals.css";

const sans = localFont({ src: "./fonts/geist.woff2", variable: "--font-sans", weight: "100 900", display: "swap", adjustFontFallback: false });
const mono = localFont({ src: "./fonts/geist-mono.woff2", variable: "--font-mono", weight: "100 900", display: "swap", adjustFontFallback: false });

export const metadata: Metadata = {
  title: "Dott Technology — Digital Engineering",
  description: "Dott Technology designs and builds high-performance websites, web applications, and custom software.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" dir="ltr" suppressHydrationWarning className={`${sans.variable} ${mono.variable}`}>
    <head><script dangerouslySetInnerHTML={{ __html: `try{var l=localStorage.getItem("dott-language");if(l==="ar"){document.documentElement.lang="ar";document.documentElement.dir="rtl"}}catch(e){}` }} /></head>
    <body><LanguageProvider>{children}</LanguageProvider></body>
  </html>;
}
