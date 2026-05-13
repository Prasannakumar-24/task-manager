import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { catchHttp, HttpError, jsonOk } from "@/lib/http";
import { TaskStatus } from "@prisma/client";

export async function GET() {
  try {
    const user = await getSession();
    if (!user) throw new HttpError(401, "Unauthorized");
    const memberships = await prisma.projectMember.findMany({
      where: { userId: user.id },
      select: { projectId: true },
    });
    const projectIds = memberships.map((m) => m.projectId);
    if (projectIds.length === 0) {
      return jsonOk({
        byStatus: { TODO: 0, IN_PROGRESS: 0, DONE: 0 },
        overdue: [],
        upcoming: [],
      });
    }
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const [grouped, overdue, upcoming] = await Promise.all([
      prisma.task.groupBy({
        by: ["status"],
        where: { projectId: { in: projectIds } },
        _count: { _all: true },
      }),
      prisma.task.findMany({
        where: {
          projectId: { in: projectIds },
          status: { not: TaskStatus.DONE },
          dueDate: { lt: startOfToday },
        },
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true } },
        },
        orderBy: { dueDate: "asc" },
        take: 20,
      }),
      prisma.task.findMany({
        where: {
          projectId: { in: projectIds },
          status: { not: TaskStatus.DONE },
          dueDate: { gte: startOfToday, lte: new Date(now.getTime() + 7 * 86400000) },
        },
        include: {
          project: { select: { id: true, name: true } },
          assignee: { select: { id: true, name: true } },
        },
        orderBy: { dueDate: "asc" },
        take: 15,
      }),
    ]);
    const byStatus = {
      TODO: 0,
      IN_PROGRESS: 0,
      DONE: 0,
    } as Record<TaskStatus, number>;
    for (const row of grouped) {
      byStatus[row.status] = row._count._all;
    }
    return jsonOk({
      byStatus,
      overdue,
      upcoming,
    });
  } catch (e) {
    return catchHttp(e);
  }
}
