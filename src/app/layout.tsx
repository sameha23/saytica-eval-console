import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Saytica Eval Console",
  description: "Model leaderboard and annotation task board.",
};

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-md px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-colors"
    >
      {children}
    </Link>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="bg-ink text-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div>
              <Link href="/" className="text-lg font-semibold tracking-tight">
                Saytica Eval Console
              </Link>
              <p className="text-xs text-slate-300">Go Global. Sound Local.</p>
            </div>
            <nav className="flex gap-1">
              <NavLink href="/leaderboard">Leaderboard</NavLink>
              <NavLink href="/board">Task Board</NavLink>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-6 py-8">{children}</main>
      </body>
    </html>
  );
}
