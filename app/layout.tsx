import ServiceWorkerRegistration from "@/components/ServiceWorkerRegistration";
import type { Metadata, Viewport } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title: "CINÉMONDE — Le monde du cinéma",
 description: "Explorez les films et les séries du monde entier.",
 applicationName: "CINÉMONDE",
 manifest: "/manifest.webmanifest",
 appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "CINÉMONDE" },
 icons: { icon: [{ url: "/icons/icon.svg", type: "image/svg+xml" }], apple: [{ url: "/icons/apple-touch-icon.svg", type: "image/svg+xml" }] },
};
export const viewport: Viewport = { themeColor: "#11100f", colorScheme: "dark", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
 return <html lang="fr"><body>{children}<ServiceWorkerRegistration /></body></html>;
}