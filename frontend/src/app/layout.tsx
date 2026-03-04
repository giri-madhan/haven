import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import SocketProvider from "../components/SocketProvider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Haven HMS | Reception",
  description: "Internal Hospital Management System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased min-h-screen bg-background text-foreground flex flex-col`}>
        <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-md">
          <div className="container flex h-14 max-w-screen-2xl items-center px-6">
            <h1 className="font-semibold text-lg tracking-tight">Haven <span className="text-foreground/60 font-normal">HMS</span></h1>
          </div>
        </header>
        <main className="flex-1 container max-w-screen-2xl mx-auto p-6">
          <SocketProvider>
            {children}
          </SocketProvider>
        </main>
      </body>
    </html>
  );
}
