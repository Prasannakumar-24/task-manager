"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

type Me = { id: string; email: string; name: string };

type ProjectInfo = {
  id: string;
  name: string;
  description: string | null;
  role: "ADMIN" | "MEMBER";
};

type Member = {
  id: string;
  userId: string;
  role: "ADMIN" | "MEMBER";
  user: { id: string; email: string; name: string };
};

type TaskRow = {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  dueDate: string | null;
  assigneeId: string | null;
  createdById: string;
  assignee: { id: string; name: string; email: string } | null;
  createdBy: { id: string; name: string; email: string };
};

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const [me, setMe] = useState<Me | null>(null);
  const [project, setProject] = useState<ProjectInfo | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!id) return;
    const cred = { credentials: "same-origin" as const };
    const [pRes, mRes, tRes, meRes] = await Promise.all([
      fetch(`/api/projects/${id}`, cred),
      fetch(`/api/projects/${id}/members`, cred),
      fetch(`/api/projects/${id}/tasks`, cred),
      fetch("/api/auth/me", cred),
    ]);
    if (meRes.ok) {
      const mj = (await meRes.json()) as { user: Me };
      setMe(mj.user);
    }
    if (!pRes.ok) {
      let msg = "Project not found or access denied.";
      if (pRes.status === 401) {
        router.push("/login");
        msg = "Please log in again.";
      }
      try {
        const j = (await pRes.json()) as { error?: string };
        if (j.error) msg = j.error;
      } catch {
        /* ignore */
      }
      setLoadError(msg);
      return;
    }
    const pj = (await pRes.json()) as { project: ProjectInfo };
    setProject(pj.project);
    if (mRes.ok) {
      const mj = (await mRes.json()) as { members: Member[] };
      setMembers(mj.members);
    }
    if (tRes.ok) {
      const tj = (await tRes.json()) as { tasks: TaskRow[] };
      setTasks(tj.tasks);
    }
    setLoadError(null);
  }, [id, router]);

  useEffect(() => {
    void reload();
  }, [reload]);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch(`/api/projects/${id}/tasks`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: taskTitle,
        dueDate: taskDue || null,
      }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setMsg(j.error ?? "Could not add task");
      return;
    }
    setTaskTitle("");
    setTaskDue("");
    void reload();
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch(`/api/projects/${id}/members`, {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setMsg(j.error ?? "Could not add member");
      return;
    }
    setInviteEmail("");
    void reload();
  }

  async function updateTaskStatus(taskId: string, status: TaskRow["status"]) {
    setMsg(null);
    const res = await fetch(`/api/projects/${id}/tasks/${taskId}`, {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setMsg(j.error ?? "Update failed");
      return;
    }
    void reload();
  }

  async function removeMember(userId: string) {
    if (!confirm("Remove this member from the project?")) return;
    setMsg(null);
    const res = await fetch(`/api/projects/${id}/members/${userId}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setMsg(j.error ?? "Could not remove");
      return;
    }
    void reload();
  }

  async function deleteProject() {
    if (!confirm("Delete this project and all tasks? This cannot be undone.")) return;
    const res = await fetch(`/api/projects/${id}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
    if (!res.ok) {
      const j = (await res.json()) as { error?: string };
      setMsg(j.error ?? "Could not delete");
      return;
    }
    router.push("/projects");
    router.refresh();
  }

  if (loadError) {
    return <p className="text-red-600">{loadError}</p>;
  }
  if (!project) {
    return <p className="text-slate-600">Loading…</p>;
  }

  const isAdmin = project.role === "ADMIN";

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-600">Project</p>
          <h1 className="text-2xl font-bold text-slate-900">{project.name}</h1>
          {project.description ? (
            <p className="mt-2 max-w-2xl text-slate-600">{project.description}</p>
          ) : null}
          <p className="mt-2 text-sm text-slate-500">
            You are <strong>{isAdmin ? "Admin" : "Member"}</strong>
          </p>
        </div>
        {isAdmin ? (
          <button
            type="button"
            onClick={() => void deleteProject()}
            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
          >
            Delete project
          </button>
        ) : null}
      </div>

      {msg ? (
        <p className="rounded-md bg-amber-50 px-4 py-2 text-sm text-amber-900">{msg}</p>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Tasks</h2>
        <form onSubmit={(e) => void addTask(e)} className="mt-4 flex flex-wrap gap-3">
          <input
            placeholder="New task title"
            required
            value={taskTitle}
            onChange={(e) => setTaskTitle(e.target.value)}
            className="min-w-[200px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="date"
            value={taskDue}
            onChange={(e) => setTaskDue(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Add task
          </button>
        </form>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2 pr-4 font-medium">Title</th>
                <th className="pb-2 pr-4 font-medium">Assignee</th>
                <th className="pb-2 pr-4 font-medium">Due</th>
                <th className="pb-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => {
                const canEdit =
                  isAdmin ||
                  me?.id === t.assigneeId ||
                  me?.id === t.createdById;
                return (
                  <tr key={t.id} className="border-b border-slate-100">
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900">{t.title}</div>
                      <div className="text-xs text-slate-500">by {t.createdBy.name}</div>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {t.assignee?.name ?? "—"}
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-3">
                      {canEdit ? (
                        <select
                          value={t.status}
                          onChange={(e) =>
                            void updateTaskStatus(
                              t.id,
                              e.target.value as TaskRow["status"],
                            )
                          }
                          className="rounded-md border border-slate-300 px-2 py-1 text-sm"
                        >
                          <option value="TODO">To do</option>
                          <option value="IN_PROGRESS">In progress</option>
                          <option value="DONE">Done</option>
                        </select>
                      ) : (
                        <span className="text-slate-600">{t.status}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {tasks.length === 0 ? (
            <p className="mt-4 text-slate-500">No tasks yet. Add one above.</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Team</h2>
        {isAdmin ? (
          <form onSubmit={(e) => void addMember(e)} className="mt-4 flex flex-wrap gap-3">
            <input
              type="email"
              placeholder="Teammate email (must be registered)"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="min-w-[240px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-900"
            >
              Add member
            </button>
          </form>
        ) : (
          <p className="mt-2 text-sm text-slate-600">Only admins can add members.</p>
        )}
        <ul className="mt-6 divide-y divide-slate-100">
          {members.map((m) => (
            <li
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
            >
              <div>
                <span className="font-medium text-slate-900">{m.user.name}</span>
                <span className="text-slate-500"> · {m.user.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    m.role === "ADMIN"
                      ? "bg-violet-100 text-violet-800"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {m.role}
                </span>
                {isAdmin && m.userId !== me?.id ? (
                  <button
                    type="button"
                    onClick={() => void removeMember(m.userId)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
