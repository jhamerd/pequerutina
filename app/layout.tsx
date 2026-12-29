import type { Metadata, Viewport } from "next";
import "@fontsource-variable/nunito";
import "@fontsource-variable/baloo-2";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "PequeRutina",
  description: "Rutinas y dinámicas sin pantallas para tu peque",
  icons: { icon: "/icon-192.png", apple: "/apple-icon.png" },
  appleWebApp: { capable: true, title: "PequeRutina" },
};
export const viewport: Viewport = { themeColor: "#fff8ee", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body><RegisterSW /><LangProvider>{children}</LangProvider></body></html>;
}
