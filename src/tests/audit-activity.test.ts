import { describe, expect, it } from "vitest";

import {
  getAuditActionTone,
  groupAuditActivity,
} from "@/features/admin/utils/audit-activity";
import type { AuditLog } from "@/features/admin/types/admin.types";

function createLog(overrides: Partial<AuditLog> = {}): AuditLog {
  return {
    id: "log-1",
    actor: {
      id: "user-1",
      universityId: "GU-001",
      firstName: "Ada",
      lastName: "Admin",
      email: "ada@example.edu",
    },
    action: "AUTH_LOGIN",
    entityType: "User",
    entityId: "user-1",
    oldValues: null,
    newValues: null,
    ipAddress: null,
    userAgent: "",
    metadata: {},
    createdAt: "2026-12-10T12:00:00Z",
    ...overrides,
  };
}

describe("audit activity helpers", () => {
  it("groups matching events while retaining distinct entities and unknown actors", () => {
    const logs = [
      createLog(),
      createLog({ id: "log-2" }),
      createLog({ id: "log-3", entityId: "user-2" }),
      createLog({ id: "log-4", actor: null }),
      createLog({ id: "log-5", actor: null }),
    ];

    const groups = groupAuditActivity(logs);

    expect(groups.map(({ count }) => count)).toEqual([2, 1, 1, 1]);
    expect(groups[0].log.id).toBe("log-1");
  });

  it("uses distinct tones for critical, sensitive, routine and neutral actions", () => {
    expect(getAuditActionTone("USER_ROLE_REVOKED")).toBe("danger");
    expect(getAuditActionTone("ROLE_PERMISSION_UPDATED")).toBe("warning");
    expect(getAuditActionTone("USER_CREATED")).toBe("success");
    expect(getAuditActionTone("AUTH_LOGIN")).toBe("warning");
    expect(getAuditActionTone("COURSE_VIEWED")).toBe("info");
  });
});
