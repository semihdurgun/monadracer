import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import PrivyProvider from "./components/PrivyProvider";
import { AuthProvider } from "./hooks/useAuth";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MONRACER",
  description: "MONRACER on Monad Games",
  icons: {
    icon: "/assets/monracer.png",
  },
  openGraph: {
    images: "/assets/monracer.png",
  },
  twitter: {
    card: "summary_large_image",
    title: "MONRACER",
    description: "MONRACER on Monad Games",
    images: "/assets/monracer.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PrivyProvider>
          <AuthProvider>
            {children}
          </AuthProvider>
        </PrivyProvider>
      </body>
    </html>
  );
}
