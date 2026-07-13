export type RoutePointDraft = {
  patrolPointId: string;
  sequence: number;
  isRequired: boolean;
  isCritical: boolean;
  photoRequired: boolean;
};

export type RouteDraft = {
  code: string;
  name: string;
  siteId: string;
  shiftPeriod: "DAY" | "NIGHT" | "CUSTOM";
  patrolRounds: number;
  ordered: boolean;
  points: RoutePointDraft[];
};

export function validateRouteDraft(route: RouteDraft): string[] {
  const errors: string[] = [];

  if (!route.code.trim()) errors.push("路線代碼不得空白");
  if (!route.name.trim()) errors.push("路線名稱不得空白");
  if (!route.siteId.trim()) errors.push("必須指定案場");
  if (!Number.isInteger(route.patrolRounds) || route.patrolRounds < 1) {
    errors.push("巡檢輪次必須是大於零的整數");
  }
  if (route.points.length === 0) errors.push("路線至少需要一個巡檢點");

  const pointIds = new Set<string>();
  const sequences = new Set<number>();

  for (const point of route.points) {
    if (pointIds.has(point.patrolPointId)) errors.push("同一路線不可重複加入同一巡檢點");
    if (sequences.has(point.sequence)) errors.push("巡檢順序不可重複");
    if (point.isCritical && !point.photoRequired) errors.push("重要巡檢點必須要求照片");
    pointIds.add(point.patrolPointId);
    sequences.add(point.sequence);
  }

  return [...new Set(errors)];
}

export function nextRouteVersion(existingVersions: number[]): number {
  return existingVersions.length === 0 ? 1 : Math.max(...existingVersions) + 1;
}
