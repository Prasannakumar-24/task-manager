"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function AppNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
    router.push("/login");
    router.refresh();
  }

  const link = (href: string, label: string) => {
    const active =
      pathname === href ||
      (href === "/projects" && pathname.startsWith("/projects"));
    return (
    <Link
      href={href}
      className={`rounded-md px-3 py-2 text-sm font-medium transition ${
        active
          ? "bg-slate-800 text-white"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
      }`}
    >
      {label}
    </Link>
    );
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-1">
          <Link href="/dashboard" className="mr-4 text-lg font-semibold text-slate-900">
            Team Tasks
          </Link>
          {link("/dashboard", "Dashboard")}
          {link("/projects", "Projects")}
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
        >
          Log out
        </button>
      </div>
    </header>
  );
}
