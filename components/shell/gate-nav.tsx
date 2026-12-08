"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icons";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/adventure/new", label: "Create Adventure", icon: "plus" },
  { href: "/join", label: "Join Adventure", icon: "party" },
  { href: "/#continue", label: "Continue Adventure", icon: "bookmark" },
  { href: "/rules", label: "Rulebook", icon: "book" },
];

export function GateNav() {
  const pathname = usePathname();
  return (
    <nav className="gate-nav frame frame-night" aria-label="Adventure menu">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} aria-current={pathname.startsWith(link.href) && link.href !== "/" && !link.href.includes("#") ? "page" : undefined}>
          <Icon name={link.icon} size={20} />
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
