import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { taskUpdateSchema } from "@/lib/schemas";
import { catchHttp, HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";
import {
  getProjectMembership,
  requireProjectMember,
} from "@/lib/project-access";
import { parseDueDate } from "@/lib/dates";
import { ProjectRole } from "@prisma/client";

type Ctx = { params: { id: string; taskId: string } };

function memberCanEditTask(
  userId: string,
  task: { assigneeId: string | null; createdById: string },
) {
  return task.assigneeId === userId || task.createdById === userId;
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId, taskId } = ctx.params;
    const membership = await requireProjectMember(user.id, projectId);
    const body = await readJsonBody(req);
    const parsed = taskUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId },
    });
    if (!task) return jsonError("Task not found", 404);
    const isAdmin = membership.role === ProjectRole.ADMIN;
    if (!isAdmin && !memberCanEditTask(user.id, task))
      return jsonError("You can only edit tasks you created or are assigned to", 403);
    const data = parsed.data;
    if (Object.keys(data).length === 0)
      return jsonError("No fields to update", 400);

    let dueDate: Date | null | undefined;
    try {
      dueDate = parseDueDate(data.dueDate, { optionalField: true });
    } catch (err) {
      if (err instanceof HttpError) return jsonError(err.message, err.status);
      throw err;
    }

    if (data.assigneeId !== undefined) {
      if (!isAdmin) {
        if (data.assigneeId !== null && data.assigneeId !== user.id)
          return jsonError("Only admins can assign tasks to other members", 403);
      }
      if (data.assigneeId) {
        const m = await getProjectMembership(data.assigneeId, projectId);
        if (!m) return jsonError("Assignee must be a project member", 400);
      }
    }

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.status !== undefined && { status: data.status }),
        ...(dueDate !== undefined && { dueDate }),
        ...(data.assigneeId !== undefined && { assigneeId: data.assigneeId }),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });
    return jsonOk({ task: updated });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId, taskId } = ctx.params;
    const membership = await requireProjectMember(user.id, projectId);
    const task = await prisma.task.findFirst({
      where: { id: taskId, projectId },
    });
    if (!task) return jsonError("Task not found", 404);
    const isAdmin = membership.role === ProjectRole.ADMIN;
    if (!isAdmin && !memberCanEditTask(user.id, task))
      return jsonError("You can only delete tasks you created or are assigned to", 403);
    await prisma.task.delete({ where: { id: taskId } });
    return jsonOk({ ok: true });
  } catch (e) {
    return catchHttp(e);
  }
}
