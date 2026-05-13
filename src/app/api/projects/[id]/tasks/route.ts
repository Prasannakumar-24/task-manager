import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { taskCreateSchema } from "@/lib/schemas";
import { catchHttp, HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";
import {
  getProjectMembership,
  requireProjectMember,
} from "@/lib/project-access";
import { parseDueDate } from "@/lib/dates";
import { TaskStatus } from "@prisma/client";

type Ctx = { params: { id: string } };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId } = ctx.params;
    await requireProjectMember(user.id, projectId);
    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
    });
    return jsonOk({ tasks });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId } = ctx.params;
    await requireProjectMember(user.id, projectId);
    const body = await readJsonBody(req);
    const parsed = taskCreateSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const { title, description, status, assigneeId } = parsed.data;
    let dueDate: Date | null;
    try {
      dueDate = parseDueDate(parsed.data.dueDate, {}) as Date | null;
    } catch (err) {
      if (err instanceof HttpError) return jsonError(err.message, err.status);
      throw err;
    }
    if (assigneeId) {
      const m = await getProjectMembership(assigneeId, projectId);
      if (!m) return jsonError("Assignee must be a project member", 400);
    }
    const task = await prisma.task.create({
      data: {
        title,
        description: description ?? null,
        status: status ?? TaskStatus.TODO,
        dueDate,
        projectId,
        assigneeId: assigneeId ?? null,
        createdById: user.id,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });
    return jsonOk({ task }, 201);
  } catch (e) {
    return catchHttp(e);
  }
}
