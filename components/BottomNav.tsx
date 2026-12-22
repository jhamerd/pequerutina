"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, Shapes, Sun, UserRound } from "lucide-react";

const TABS = [["/hoy", "Hoy", Sun], ["/dinamicas", "Dinámicas", Shapes], ["/rutina", "Rutina", CalendarCheck], ["/perfil", "Perfil", UserRound]] as const;

export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(([href, label, Icon]) => {
          const on = path === href;
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-1 py-2 text-xs font-bold ${on ? "text-ink" : "text-muted"}`}>
                <span className={`rounded-full px-4 py-1 ${on ? "bg-sage" : ""}`}><Icon size={22} aria-hidden /></span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
