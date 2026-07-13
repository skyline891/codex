import { describe, expect, it } from "vitest";
import { nextRouteVersion, validateRouteDraft } from "./patrol-domain";

const baseRoute = {
  code: "NIGHT-01",
  name: "夜班第一輪",
  siteId: "site-1",
  shiftPeriod: "NIGHT" as const,
  patrolRounds: 1,
  ordered: true,
};

describe("patrol route domain", () => {
  it("requires photos on critical points", () => {
    const errors = validateRouteDraft({
      ...baseRoute,
      points: [
        {
          patrolPointId: "point-1",
          sequence: 1,
          isRequired: true,
          isCritical: true,
          photoRequired: false,
        },
      ],
    });

    expect(errors).toContain("重要巡檢點必須要求照片");
  });

  it("rejects duplicate point ids and sequence numbers", () => {
    const errors = validateRouteDraft({
      ...baseRoute,
      points: [
        { patrolPointId: "point-1", sequence: 1, isRequired: true, isCritical: false, photoRequired: false },
        { patrolPointId: "point-1", sequence: 1, isRequired: true, isCritical: false, photoRequired: false },
      ],
    });

    expect(errors).toContain("同一路線不可重複加入同一巡檢點");
    expect(errors).toContain("巡檢順序不可重複");
  });

  it("allocates monotonically increasing versions", () => {
    expect(nextRouteVersion([])).toBe(1);
    expect(nextRouteVersion([1, 2, 4])).toBe(5);
  });
});
