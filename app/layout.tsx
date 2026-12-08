import type { Metadata } from "next";
import Link from "next/link";
import { Preferences } from "@/components/shell/preferences";
import "./globals.css";

export const metadata: Metadata = {
  title: "When the Flowers Fade",
  description: "A browser companion for the cooperative physical adventure. The cards stay on the table.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Preferences />
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header">
          <Link className="brand" href="/">When the Flowers Fade</Link>
          <nav className="nav-row" aria-label="Site">
            <Link href="/rules">Rulebook</Link>
            <Link href="/settings">Settings</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="site-footer">The cards are the gameplay. The table is the world. The website is the engine.</footer>
      </body>
    </html>
  );
}
