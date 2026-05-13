import { HttpError } from "./http";

/** For PATCH: undefined means leave unchanged. For POST: undefined means no due date. */
export function parseDueDate(
  value: string | null | undefined,
  options: { optionalField?: boolean } = {},
): Date | null | undefined {
  const { optionalField } = options;
  if (optionalField && value === undefined) return undefined;
  if (value == null || value === "") return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) throw new HttpError(400, "Invalid due date");
  return d;
}
