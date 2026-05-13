import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { memberRoleSchema } from "@/lib/schemas";
import { catchHttp, HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";
import { requireProjectAdmin } from "@/lib/project-access";
import { ProjectRole } from "@prisma/client";

type Ctx = { params: { id: string; userId: string } };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId, userId: targetUserId } = ctx.params;
    await requireProjectAdmin(user.id, projectId);
    const body = await readJsonBody(req);
    const parsed = memberRoleSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const { role } = parsed.data;
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: targetUserId } },
    });
    if (!member) return jsonError("Member not found", 404);
    if (member.role === ProjectRole.ADMIN && role === ProjectRole.MEMBER) {
      const adminCount = await prisma.projectMember.count({
        where: { projectId, role: ProjectRole.ADMIN },
      });
      if (adminCount <= 1)
        return jsonError("Project must keep at least one admin", 400);
    }
    const updated = await prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId: targetUserId } },
      data: { role },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
    return jsonOk({
      member: {
        id: updated.id,
        userId: updated.userId,
        role: updated.role,
        joinedAt: updated.joinedAt,
        user: updated.user,
      },
    });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function DELETE(_req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId, userId: targetUserId } = ctx.params;
    await requireProjectAdmin(user.id, projectId);
    const member = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: targetUserId } },
    });
    if (!member) return jsonError("Member not found", 404);
    if (member.role === ProjectRole.ADMIN) {
      const adminCount = await prisma.projectMember.count({
        where: { projectId, role: ProjectRole.ADMIN },
      });
      if (adminCount <= 1)
        return jsonError("Cannot remove the only admin", 400);
    }
    await prisma.projectMember.delete({
      where: { projectId_userId: { projectId, userId: targetUserId } },
    });
    return jsonOk({ ok: true });
  } catch (e) {
    return catchHttp(e);
  }
}
