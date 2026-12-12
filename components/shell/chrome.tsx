"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/shell/site-header";
import { Flourish } from "@/components/ui/ornaments";

const IMMERSIVE = [/^\/$/, /^\/digital(\/|$)/, /^\/characters(\/|$)/, /^\/library(\/|$)/, /^\/settings(\/|$)/, /^\/profile(\/|$)/];

export function isImmersive(pathname: string | null): boolean {
  return IMMERSIVE.some((pattern) => pattern.test(pathname ?? ""));
}

export function SiteChromeHeader() {
  const pathname = usePathname();
  return isImmersive(pathname) ? null : <SiteHeader />;
}

export function SiteChromeFooter() {
  const pathname = usePathname();
  if (isImmersive(pathname)) return null;
  return (
    <footer className="site-footer">
      <Flourish width={70} />
      <span>The castle plays the rules. You choose the actions.</span>
      <Flourish width={70} />
    </footer>
  );
}
