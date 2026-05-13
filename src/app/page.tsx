import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-slate-900 to-slate-800 text-white">
      <div className="mx-auto flex max-w-3xl flex-1 flex-col justify-center px-6 py-16 text-center">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Team Task Manager
        </h1>
        <p className="mt-4 text-lg text-slate-300">
          Organize projects, invite teammates with admin or member roles, assign work,
          and stay ahead of deadlines from one dashboard.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/signup"
            className="rounded-lg bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow hover:bg-slate-100"
          >
            Create account
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-500 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-700/50"
          >
            Log in
          </Link>
        </div>
      </div>
    </div>
  );
}
