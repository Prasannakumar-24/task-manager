"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type DashboardData = {
  byStatus: { TODO: number; IN_PROGRESS: number; DONE: number };
  overdue: Array<{
    id: string;
    title: string;
    dueDate: string | null;
    project: { id: string; name: string };
    assignee: { id: string; name: string } | null;
  }>;
  upcoming: Array<{
    id: string;
    title: string;
    dueDate: string | null;
    project: { id: string; name: string };
    assignee: { id: string; name: string } | null;
  }>;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/dashboard", { credentials: "same-origin" });
      if (!res.ok) {
        let msg = "Could not load dashboard.";
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        if (res.status === 401) msg = "Please log in again.";
        setErr(msg);
        return;
      }
      const json = (await res.json()) as DashboardData;
      setData(json);
    })();
  }, []);

  if (err) {
    return <p className="text-red-600">{err}</p>;
  }
  if (!data) {
    return <p className="text-slate-600">Loading…</p>;
  }

  const cards = [
    { label: "To do", value: data.byStatus.TODO, color: "bg-amber-100 text-amber-900" },
    { label: "In progress", value: data.byStatus.IN_PROGRESS, color: "bg-sky-100 text-sky-900" },
    { label: "Done", value: data.byStatus.DONE, color: "bg-emerald-100 text-emerald-900" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-slate-600">
          Task counts across all your projects, plus what needs attention.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <div
            key={c.label}
            className={`rounded-xl border border-slate-200 p-5 shadow-sm ${c.color}`}
          >
            <p className="text-sm font-medium opacity-80">{c.label}</p>
            <p className="mt-2 text-3xl font-bold tabular-nums">{c.value}</p>
          </div>
        ))}
      </div>
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Overdue</h2>
        {data.overdue.length === 0 ? (
          <p className="mt-3 text-slate-600">No overdue open tasks. Nice work.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.overdue.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link
                    href={`/projects/${t.project.id}`}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    {t.title}
                  </Link>
                  <p className="text-sm text-slate-500">
                    {t.project.name}
                    {t.assignee ? ` · ${t.assignee.name}` : ""}
                  </p>
                </div>
                <span className="text-sm text-red-600">
                  Due {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Due in the next 7 days</h2>
        {data.upcoming.length === 0 ? (
          <p className="mt-3 text-slate-600">Nothing due this week.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {data.upcoming.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <Link
                    href={`/projects/${t.project.id}`}
                    className="font-medium text-indigo-600 hover:underline"
                  >
                    {t.title}
                  </Link>
                  <p className="text-sm text-slate-500">{t.project.name}</p>
                </div>
                <span className="text-sm text-slate-600">
                  {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
