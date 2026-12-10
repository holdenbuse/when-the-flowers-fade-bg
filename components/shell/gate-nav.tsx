"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icons";

const LINKS: { href: string; label: string; icon: IconName; current: (pathname: string) => boolean }[] = [
  { href: "/", label: "Home", icon: "home", current: (pathname) => pathname === "/" },
  { href: "/digital", label: "Create Adventure", icon: "plus", current: (pathname) => pathname === "/digital" },
  { href: "/digital/join", label: "Join Adventure", icon: "party", current: (pathname) => pathname.startsWith("/digital/join") },
  { href: "/#continue", label: "Continue Adventure", icon: "bookmark", current: () => false },
  { href: "/rules", label: "Rulebook", icon: "book", current: (pathname) => pathname.startsWith("/rules") },
];

export function GateNav() {
  const pathname = usePathname();
  return (
    <nav className="gate-nav frame frame-night" aria-label="Adventure menu">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} aria-current={link.current(pathname) ? "page" : undefined}>
          <Icon name={link.icon} size={20} />
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
