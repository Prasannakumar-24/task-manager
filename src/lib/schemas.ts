import { z } from "zod";
import { ProjectRole, TaskStatus } from "@prisma/client";

export const registerSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(1, "Name is required").max(120),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const projectCreateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
});

export const projectUpdateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional().nullable(),
});

export const memberAddSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(ProjectRole).optional().default(ProjectRole.MEMBER),
});

export const memberRoleSchema = z.object({
  role: z.nativeEnum(ProjectRole),
});

export const taskCreateSchema = z.object({
  title: z.string().min(1).max(300),
  description: z.string().max(5000).optional().nullable(),
  status: z.nativeEnum(TaskStatus).optional(),
  dueDate: z.string().max(40).optional().nullable(),
  assigneeId: z.string().min(1).max(40).optional().nullable(),
});

export const taskUpdateSchema = z.object({
  title: z.string().min(1).max(300).optional(),
  description: z.string().max(5000).optional().nullable(),
  status: z.nativeEnum(TaskStatus).optional(),
  dueDate: z.string().max(40).optional().nullable(),
  assigneeId: z.string().min(1).max(40).optional().nullable(),
});
