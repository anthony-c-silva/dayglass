import type { Metadata, Viewport } from "next";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dayglass",
  description: "Agenda, clima, cotações, feriados e jogos do dia",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#0c1322",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
