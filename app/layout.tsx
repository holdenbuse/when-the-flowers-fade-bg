import type { Metadata, Viewport } from "next";
import { Cinzel, Cormorant_Garamond, EB_Garamond } from "next/font/google";
import { SiteChromeFooter, SiteChromeHeader } from "@/components/shell/chrome";
import { ReadyRoot } from "@/components/shell/ready-root";
import { GameRuntime } from "@/components/game/runtime";
import { Lily, Wisteria } from "@/components/ui/ornaments";
import "./globals.css";
import "./game.css";
import "./screens.css";
import "./memories.css";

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
  description: "A cooperative fantasy adventure through a fading castle.",
};

export const viewport: Viewport = {
  themeColor: "#140c1c",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${cinzel.variable} ${cormorant.variable} ${garamond.variable}`}>
      <body>
        <GameRuntime />
        <div className="backdrop-decor" aria-hidden>
          <Wisteria height={150} className="wisteria-l" />
          <Wisteria height={110} className="wisteria-l2" />
          <Wisteria height={140} className="wisteria-r" />
          <Wisteria height={100} className="wisteria-r2" />
          <Lily size={150} className="lily-bl" />
          <Lily size={130} className="lily-br" />
        </div>
        <ReadyRoot>
          <a className="skip" href="#main">Skip to content</a>
          <SiteChromeHeader />
          <main id="main">{children}</main>
          <SiteChromeFooter />
        </ReadyRoot>
      </body>
    </html>
  );
}
