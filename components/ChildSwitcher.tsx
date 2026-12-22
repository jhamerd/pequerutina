"use client";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProvider";
import { Chip } from "./ui";

export function ChildSwitcher() {
  const path = usePathname();
  const { children, child, selectChild } = useApp();
  if (children.length < 2 || path === "/perfil") return null;

  return (
    <div role="group" aria-label="Cambiar de peque" className="mb-3 flex gap-2 overflow-x-auto pb-1">
      {children.map((c) => (
        <Chip key={c.id} active={c.id === child.id} onClick={() => selectChild(c.id)}>{c.name}</Chip>
      ))}
    </div>
  );
}
