import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { memberAddSchema } from "@/lib/schemas";
import { catchHttp, HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";
import { requireProjectAdmin, requireProjectMember } from "@/lib/project-access";

type Ctx = { params: { id: string } };

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId } = ctx.params;
    await requireProjectMember(user.id, projectId);
    const members = await prisma.projectMember.findMany({
      where: { projectId },
      include: { user: { select: { id: true, email: true, name: true } } },
      orderBy: { joinedAt: "asc" },
    });
    return jsonOk({
      members: members.map((m) => ({
        id: m.id,
        userId: m.userId,
        role: m.role,
        joinedAt: m.joinedAt,
        user: m.user,
      })),
    });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const { id: projectId } = ctx.params;
    await requireProjectAdmin(user.id, projectId);
    const body = await readJsonBody(req);
    const parsed = memberAddSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const { email, role } = parsed.data;
    const target = await prisma.user.findUnique({ where: { email } });
    if (!target) return jsonError("No user with that email", 404);
    const existing = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId, userId: target.id },
      },
    });
    if (existing) return jsonError("User is already a member", 409);
    const member = await prisma.projectMember.create({
      data: { projectId, userId: target.id, role },
      include: { user: { select: { id: true, email: true, name: true } } },
    });
    return jsonOk(
      {
        member: {
          id: member.id,
          userId: member.userId,
          role: member.role,
          joinedAt: member.joinedAt,
          user: member.user,
        },
      },
      201,
    );
  } catch (e) {
    return catchHttp(e);
  }
}
