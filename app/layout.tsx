import PostUploadDock from "@/components/reusable/PostUploadDock";
import ReduxProvider from "@/components/reusable/ReduxProvider";
import ScrollToTopOnNavigate from "@/components/reusable/ScrollToTopOnNavigate";
import { AppConfig } from "@/config/app.config";
import type { Metadata } from "next";
import localFont from "next/font/local";
import NextTopLoader from "nextjs-toploader";
import { Toaster } from "react-hot-toast";
import "./globals.css";

// If loading a variable font, you don't need to specify the font weight
const segoeUi = localFont({
  src: "../public/font/Segoe UI.ttf",
  variable: "--font-segoe-ui",
});

export const metadata: Metadata = {
  title: "Mind Unite",
  description: AppConfig().app.slogan,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${segoeUi.className} ${segoeUi.variable}`}
        style={{
          fontFamily:
            '"Twemoji Country Flags", var(--font-segoe-ui), "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif',
        }}
        suppressHydrationWarning
      >
        <NextTopLoader
          color="#04a1b7"
          initialPosition={0.08}
          crawlSpeed={200}
          height={2}
          crawl={true}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow="0 0 10px #04a1b7,0 0 5px #04a1b7"
          zIndex={99999}
        />
        <ScrollToTopOnNavigate />
        <Toaster containerStyle={{ zIndex: 100000 }} />
        <ReduxProvider>
          {children}
          <PostUploadDock />
        </ReduxProvider>
      </body>
    </html>
  );
}

