import { ProjectRole } from "@prisma/client";
import { prisma } from "./prisma";
import { HttpError } from "./http";

export type ProjectAccess = {
  projectId: string;
  role: ProjectRole;
};

export async function getProjectMembership(
  userId: string,
  projectId: string,
): Promise<ProjectAccess | null> {
  const row = await prisma.projectMember.findUnique({
    where: {
      projectId_userId: { projectId, userId },
    },
    select: { projectId: true, role: true },
  });
  return row;
}

export async function requireProjectMember(
  userId: string,
  projectId: string,
) {
  const m = await getProjectMembership(userId, projectId);
  if (!m) throw new HttpError(403, "Forbidden");
  return m;
}

export async function requireProjectAdmin(
  userId: string,
  projectId: string,
) {
  const m = await requireProjectMember(userId, projectId);
  if (m.role !== ProjectRole.ADMIN) throw new HttpError(403, "Admin role required");
  return m;
}
