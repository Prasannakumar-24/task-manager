import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { projectUpdateSchema } from "@/lib/schemas";
import { catchHttp, HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";
import {
  requireProjectAdmin,
  requireProjectMember,
} from "@/lib/project-access";

type Ctx = { params: { id: string } };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id } = ctx.params;
    await requireProjectMember(user.id, id);
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            user: { select: { id: true, email: true, name: true } },
          },
        },
        _count: { select: { tasks: true } },
      },
    });
    if (!project) return jsonError("Not found", 404);
    const me = project.members.find((m) => m.userId === user.id);
    if (!me) return jsonError("Forbidden", 403);
    return jsonOk({
      project: {
        id: project.id,
        name: project.name,
        description: project.description,
        createdAt: project.createdAt,
        updatedAt: project.updatedAt,
        creatorId: project.creatorId,
        role: me.role,
        memberCount: project.members.length,
        taskCount: project._count.tasks,
      },
    });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id } = ctx.params;
    await requireProjectAdmin(user.id, id);
    const body = await readJsonBody(req);
    const parsed = projectUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const data = parsed.data;
    if (Object.keys(data).length === 0)
      return jsonError("No fields to update", 400);
    const project = await prisma.project.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
      },
    });
    return jsonOk({ project });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id } = ctx.params;
    await requireProjectAdmin(user.id, id);
    await prisma.project.delete({ where: { id } });
    return jsonOk({ ok: true });
  } catch (e) {
    return catchHttp(e);
  }
}
