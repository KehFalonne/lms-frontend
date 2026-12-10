import type { AuditLog } from "../types/admin.types";

export type AuditActivityGroup = {
  log: AuditLog;
  count: number;
};

export type AuditActionTone = "danger" | "warning" | "success" | "info";

export function groupAuditActivity(logs: AuditLog[]): AuditActivityGroup[] {
  const groups: AuditActivityGroup[] = [];
  const groupsByKey = new Map<string, AuditActivityGroup>();

  for (const log of logs) {
    const actorKey = log.actor?.id ?? log.id;
    const entityKey = log.entityId ?? log.id;
    const key = JSON.stringify([log.action, actorKey, log.entityType, entityKey]);
    const existing = groupsByKey.get(key);

    if (existing) {
      existing.count += 1;
      continue;
    }

    const group = { log, count: 1 };
    groupsByKey.set(key, group);
    groups.push(group);
  }

  return groups;
}

export function getAuditActionTone(action: string): AuditActionTone {
  const normalizedAction = action.toUpperCase();

  if (
    ["DELETE", "REVOKE", "DEACTIVATE", "INVALIDATE", "FAILED", "SUSPEND", "LOCK"].some(
      (keyword) => normalizedAction.includes(keyword)
    )
  ) {
    return "danger";
  }

  if (
    ["AUTH_", "PASSWORD", "ROLE", "PERMISSION", "UPDATE", "RESET"].some((keyword) =>
      normalizedAction.includes(keyword)
    )
  ) {
    return "warning";
  }

  if (
    ["CREATE", "ASSIGN", "PUBLISH", "ACTIVATE"].some((keyword) =>
      normalizedAction.includes(keyword)
    )
  ) {
    return "success";
  }

  return "info";
}
