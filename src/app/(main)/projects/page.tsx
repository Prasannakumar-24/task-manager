"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type ProjectRow = {
  id: string;
  name: string;
  description: string | null;
  role: "ADMIN" | "MEMBER";
  createdAt: string;
  _count: { tasks: number; members: number };
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectRow[] | undefined>(undefined);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      setLoadError(null);
      const res = await fetch("/api/projects", { credentials: "same-origin" });
      if (!res.ok) {
        let msg = "Could not load projects.";
        if (res.status === 401) msg = "Session expired. Please log in again.";
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        setLoadError(msg);
        return;
      }
      const json = (await res.json()) as { projects: ProjectRow[] };
      setProjects(json.projects);
    })();
  }, []);

  if (loadError) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">{loadError}</p>
        <Link href="/login" className="text-indigo-600 hover:underline">
          Go to login
        </Link>
      </div>
    );
  }
  if (projects === undefined) return <p className="text-slate-600">Loading…</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
          <p className="mt-1 text-slate-600">Teams you belong to and your role.</p>
        </div>
        <Link
          href="/projects/new"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          New project
        </Link>
      </div>
      {projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-600">
          You are not in any project yet. Create one to get started.
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {projects.map((p) => (
            <li key={p.id}>
              <Link
                href={`/projects/${p.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-slate-900">{p.name}</h2>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      p.role === "ADMIN"
                        ? "bg-violet-100 text-violet-800"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {p.role === "ADMIN" ? "Admin" : "Member"}
                  </span>
                </div>
                {p.description ? (
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                ) : null}
                <p className="mt-3 text-xs text-slate-500">
                  {p._count.members} members · {p._count.tasks} tasks
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
