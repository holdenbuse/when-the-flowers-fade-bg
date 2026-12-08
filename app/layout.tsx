import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, EB_Garamond } from "next/font/google";
import { Preferences } from "@/components/shell/preferences";
import { SiteHeader } from "@/components/shell/site-header";
import { Flourish, Lily, Wisteria } from "@/components/ui/ornaments";
import "./globals.css";

const cinzel = Cinzel({ subsets: ["latin"], variable: "--font-cinzel", display: "swap" });
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});
const garamond = EB_Garamond({ subsets: ["latin"], variable: "--font-garamond", display: "swap" });

export const metadata: Metadata = {
  title: "When the Flowers Fade",
  description: "A browser companion for the cooperative physical adventure. The cards stay on the table.",
};

export const viewport: Viewport = {
  themeColor: "#101c16",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cinzel.variable} ${cormorant.variable} ${garamond.variable}`}>
      <body>
        <Preferences />
        <div className="backdrop-decor" aria-hidden>
          <Wisteria height={150} className="wisteria-l" />
          <Wisteria height={110} className="wisteria-l2" />
          <Wisteria height={140} className="wisteria-r" />
          <Wisteria height={100} className="wisteria-r2" />
          <Lily size={150} className="lily-bl" />
          <Lily size={130} className="lily-br" />
        </div>
        <div className="app-root">
          <a className="skip" href="#main">Skip to content</a>
          <SiteHeader />
          <main id="main">{children}</main>
          <footer className="site-footer">
            <Flourish width={70} />
            <span>The cards are the gameplay. The table is the world. The website is the engine.</span>
            <Flourish width={70} />
          </footer>
        </div>
      </body>
    </html>
  );
}
