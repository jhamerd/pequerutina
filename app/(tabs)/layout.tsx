import { AppProvider } from "@/components/AppProvider";
export default function TabsLayout({ children }: { children: React.ReactNode }) {
  return <AppProvider>{children}</AppProvider>;
}
