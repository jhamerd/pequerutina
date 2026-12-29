"use client";
import { useI18n } from "./LangProvider";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, ChartColumn, Shapes, Sun, UsersRound } from "lucide-react";

const TABS = [["/hoy", "today", Sun], ["/dinamicas", "games", Shapes], ["/rutina", "routine", CalendarCheck], ["/avance", "progress", ChartColumn], ["/perfil", "profile", UsersRound]] as const;

export function BottomNav() {
  const path = usePathname();
  const { t } = useI18n();
  return (
    <nav className="fixed inset-x-0 bottom-0 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(([href, label, Icon]) => {
          const on = path === href;
          return (
            <li key={href}>
              <Link href={href} aria-current={on ? "page" : undefined} className={`flex flex-col items-center gap-1 py-2 text-xs font-bold ${on ? "text-ink" : "text-muted"}`}>
                <span className={`rounded-full px-4 py-1 ${on ? "bg-sage text-on-primary" : ""}`}><Icon size={22} aria-hidden /></span>
                {t.nav[label]}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
