import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "CINÉMONDE — Le monde du cinéma", description: "Explorez les films et les séries du monde entier.", applicationName: "CINÉMONDE", manifest: "/manifest.webmanifest" };
export const viewport: Viewport = { themeColor: "#11100f", colorScheme: "dark" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="fr"><body>{children}</body></html>; }
