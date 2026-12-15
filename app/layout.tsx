import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { FeedbackButton } from "@/components/feedback";
import { SignOutButton } from "@/components/sign-out-button";
import { currentUser } from "@/lib/auth";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stavební deník",
  description: "Elektronický stavební deník: rychlý denní zápis z mobilu, šablony, diktát, fotky a export do PDF.",
  appleWebApp: { capable: true, title: "Stavební deník" },
};

export const viewport: Viewport = { themeColor: "#f59e0b" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();

  return (
    <html lang="cs">
      <body className="min-h-screen bg-stone-100 text-slate-900 antialiased">
        <header className="bg-slate-900 text-white">
          <nav className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-3">
            <Link href="/" className="text-lg font-bold">
              🏗️ Stavební deník
            </Link>
            <span className="ml-auto flex items-center gap-4 text-sm text-slate-300">
              <Link href="/o-demu" className="hover:text-white">
                O demu
              </Link>
              <Link href="/placena-verze?zdroj=hlavicka" prefetch={false} className="hidden hover:text-white sm:inline">
                Placená verze
              </Link>
              <FeedbackButton />
              {user ? (
                <>
                  <span className="hidden sm:inline">{user.email}</span>
                  <SignOutButton />
                </>
              ) : (
                <Link href="/auth/sign-in" className="text-base text-white">
                  Přihlásit
                </Link>
              )}
            </span>
          </nav>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>
      </body>
    </html>
  );
}
