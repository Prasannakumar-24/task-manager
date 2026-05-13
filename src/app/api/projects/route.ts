import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { projectCreateSchema } from "@/lib/schemas";
import { catchHttp, HttpError, jsonError, jsonOk } from "@/lib/http";
import { readJsonBody } from "@/lib/read-json-body";
import { ProjectRole } from "@prisma/client";

export async function GET() {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const memberships = await prisma.projectMember.findMany({
      where: { userId: user.id },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            description: true,
            createdAt: true,
            updatedAt: true,
            _count: { select: { tasks: true, members: true } },
          },
        },
      },
      orderBy: { joinedAt: "desc" },
    });
    const projects = memberships.map((m) => ({
      ...m.project,
      role: m.role,
      memberSince: m.joinedAt,
    }));
    return jsonOk({ projects });
  } catch (e) {
    return catchHttp(e);
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const body = await readJsonBody(req);
    const parsed = projectCreateSchema.safeParse(body);
    if (!parsed.success) {
      const msg = parsed.error.errors.map((e) => e.message).join("; ");
      return jsonError(msg || "Invalid input", 400);
    }
    const { name, description } = parsed.data;
    const project = await prisma.$transaction(async (tx) => {
      const p = await tx.project.create({
        data: {
          name,
          description: description ?? null,
          creatorId: user.id,
        },
      });
      await tx.projectMember.create({
        data: {
          projectId: p.id,
          userId: user.id,
          role: ProjectRole.ADMIN,
        },
      });
      return p;
    });
    return jsonOk({ project }, 201);
  } catch (e) {
    return catchHttp(e);
  }
}
