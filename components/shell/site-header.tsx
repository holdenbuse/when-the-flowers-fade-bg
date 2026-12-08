"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icons";
import { Lily } from "@/components/ui/ornaments";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "castle" },
  { href: "/rules", label: "Rulebook", icon: "book" },
  { href: "/settings", label: "Settings", icon: "gear" },
];

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <Link className="brand" href="/" aria-label="When the Flowers Fade, home">
        <Lily size={46} />
        <span className="brand-text" aria-hidden>
          <span className="brand-title">When the Flowers Fade</span>
          <span className="brand-sub">DIGITAL COMPANION</span>
        </span>
      </Link>
      <nav className="site-nav" aria-label="Site">
        {LINKS.map((link) => {
          const current = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link key={link.href} href={link.href} aria-current={current ? "page" : undefined} aria-label={link.label}>
              <Icon name={link.icon} size={20} />
              <span className="nav-text" aria-hidden>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
