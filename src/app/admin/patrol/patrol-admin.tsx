"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type ShiftPeriod = "DAY" | "NIGHT" | "CUSTOM";
type PatrolPointStatus = "DRAFT" | "ACTIVE" | "SUSPENDED" | "MAINTENANCE" | "RETIRED";

type PatrolPoint = {
  id: string;
  code: string;
  name: string;
  geofenceMeters: number;
  isRequired: boolean;
  isCritical: boolean;
  photoRequired: boolean;
  status: PatrolPointStatus;
};

type RouteItem = PatrolPoint & { sequence: number };

type PatrolPointApiRow = {
  id: string;
  code: string;
  name: string;
  geofenceMeters: number;
  isRequired: boolean;
  isCritical: boolean;
  photoRequired: boolean;
  status: PatrolPointStatus;
};

const demoSiteId = "11111111-1111-4111-8111-111111111111";

const initialPoints: PatrolPoint[] = [
  { id: "21111111-1111-4111-8111-111111111111", code: "GATE", name: "大門入口", geofenceMeters: 80, isRequired: true, isCritical: false, photoRequired: false, status: "ACTIVE" },
  { id: "21111111-1111-4111-8111-111111111112", code: "PUMP", name: "消防泵浦室", geofenceMeters: 60, isRequired: true, isCritical: true, photoRequired: true, status: "ACTIVE" },
  { id: "21111111-1111-4111-8111-111111111113", code: "ROOF", name: "頂樓水塔", geofenceMeters: 100, isRequired: true, isCritical: true, photoRequired: true, status: "ACTIVE" },
];

function asRouteItems(points: PatrolPoint[]): RouteItem[] {
  return points.map((point, index) => ({ ...point, sequence: index + 1 }));
}

function optionalNumber(value: FormDataEntryValue | null): number | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

export function PatrolAdmin() {
  const [points, setPoints] = useState<PatrolPoint[]>(initialPoints);
  const [routeItems, setRouteItems] = useState<RouteItem[]>(asRouteItems(initialPoints));
  const [routeCode, setRouteCode] = useState("NIGHT-01");
  const [routeName, setRouteName] = useState("夜班第一輪");
  const [shiftPeriod, setShiftPeriod] = useState<ShiftPeriod>("NIGHT");
  const [patrolRounds, setPatrolRounds] = useState(1);
  const [ordered, setOrdered] = useState(true);
  const [message, setMessage] = useState("正在讀取巡檢主檔；資料庫未啟動時會保留示範資料。");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPatrolPoints() {
      try {
        const response = await fetch("/api/admin/patrol-points", { signal: controller.signal });
        if (!response.ok) throw new Error("巡檢點 API 尚未可用");
        const result = await response.json() as { data?: PatrolPointApiRow[] };
        const loaded = result.data ?? [];
        if (loaded.length > 0) {
          setPoints(loaded);
          setRouteItems(asRouteItems(loaded));
          setMessage(`已由資料庫載入 ${loaded.length} 個巡檢點。`);
        } else {
          setPoints([]);
          setRouteItems([]);
          setMessage("資料庫目前沒有巡檢點，請先建立第一個點位。");
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setMessage("資料庫尚未啟動，目前使用示範資料；介面與 API payload 可先行驗證。");
      }
    }

    void loadPatrolPoints();
    return () => controller.abort();
  }, []);

  const criticalCount = useMemo(() => points.filter((point) => point.isCritical).length, [points]);

  async function createPoint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const isCritical = form.get("isCritical") === "on";
    const payload = {
      siteId: demoSiteId,
      code: String(form.get("code") ?? "").trim(),
      name: String(form.get("name") ?? "").trim(),
      description: String(form.get("description") ?? "").trim(),
      latitude: optionalNumber(form.get("latitude")),
      longitude: optionalNumber(form.get("longitude")),
      geofenceMeters: Number(form.get("geofenceMeters") ?? 100),
      isRequired: form.get("isRequired") === "on",
      isCritical,
      photoRequired: isCritical || form.get("photoRequired") === "on",
      checklistRequired: form.get("checklistRequired") === "on",
      customerCanView: form.get("customerCanView") === "on",
    };

    try {
      const response = await fetch("/api/admin/patrol-points", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "建立失敗");

      const created: PatrolPoint = {
        id: result.data.id,
        code: result.data.code,
        name: result.data.name,
        geofenceMeters: result.data.geofenceMeters,
        isRequired: result.data.isRequired,
        isCritical: result.data.isCritical,
        photoRequired: result.data.photoRequired,
        status: result.data.status,
      };
      setPoints((current) => [created, ...current]);
      setMessage(`已建立巡檢點：${created.name}`);
      formElement.reset();
    } catch (error) {
      setMessage(`建立巡檢點失敗：${error instanceof Error ? error.message : "未知錯誤"}`);
    } finally {
      setSaving(false);
    }
  }

  function addToRoute(point: PatrolPoint) {
    if (routeItems.some((item) => item.id === point.id)) {
      setMessage(`${point.name} 已在目前路線內。`);
      return;
    }
    setRouteItems((current) => [...current, { ...point, sequence: current.length + 1 }]);
  }

  function moveRouteItem(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= routeItems.length) return;
    const next = [...routeItems];
    [next[index], next[target]] = [next[target], next[index]];
    setRouteItems(next.map((item, itemIndex) => ({ ...item, sequence: itemIndex + 1 })));
  }

  function removeRouteItem(id: string) {
    setRouteItems((current) => current
      .filter((item) => item.id !== id)
      .map((item, index) => ({ ...item, sequence: index + 1 })));
  }

  async function saveRoute(publish: boolean) {
    if (!routeCode.trim() || !routeName.trim()) {
      setMessage("路線代碼與名稱不得空白。");
      return;
    }
    if (routeItems.length === 0) {
      setMessage("路線至少需要一個巡檢點。");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/routes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          siteId: demoSiteId,
          code: routeCode.trim(),
          name: routeName.trim(),
          shiftPeriod,
          patrolRounds,
          ordered,
          points: routeItems.map((item) => ({
            patrolPointId: item.id,
            sequence: item.sequence,
            isRequired: item.isRequired,
            isCritical: item.isCritical,
            photoRequired: item.photoRequired,
          })),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "路線建立失敗");

      if (publish) {
        const publishResponse = await fetch(`/api/admin/routes/${result.data.version.id}/publish`, { method: "POST" });
        const publishResult = await publishResponse.json();
        if (!publishResponse.ok) throw new Error(publishResult.error ?? "發布失敗");
        setMessage(`路線 ${routeName} V${publishResult.data.version} 已發布；後續異動必須建立新版本。`);
      } else {
        setMessage(`路線 ${routeName} 的 V1 草稿已建立。`);
      }
    } catch (error) {
      setMessage(`建立路線失敗：${error instanceof Error ? error.message : "未知錯誤"}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section className="grid">
        <article className="card stat"><strong>{points.length}</strong><span className="muted">啟用巡檢點</span></article>
        <article className="card stat"><strong>{criticalCount}</strong><span className="muted">重要巡檢點</span></article>
        <article className="card stat"><strong>{routeItems.length}</strong><span className="muted">目前路線點數</span></article>
      </section>

      <div className="notice section" role="status" aria-live="polite">{message}</div>

      <section className="grid two section">
        <article className="panel">
          <h2>新增巡檢點</h2>
          <form onSubmit={createPoint}>
            <div className="form-grid">
              <div className="field"><label htmlFor="code">點位代碼</label><input id="code" name="code" required maxLength={50} placeholder="例如 PUMP-01" /></div>
              <div className="field"><label htmlFor="name">點位名稱</label><input id="name" name="name" required maxLength={120} placeholder="例如 消防泵浦室" /></div>
              <div className="field"><label htmlFor="latitude">緯度</label><input id="latitude" name="latitude" type="number" step="0.000001" min="-90" max="90" placeholder="25.033000" /></div>
              <div className="field"><label htmlFor="longitude">經度</label><input id="longitude" name="longitude" type="number" step="0.000001" min="-180" max="180" placeholder="121.565400" /></div>
              <div className="field"><label htmlFor="geofenceMeters">定位容許半徑（公尺）</label><input id="geofenceMeters" name="geofenceMeters" type="number" min="10" max="5000" defaultValue="100" /></div>
              <div className="field full"><label htmlFor="description">巡檢說明</label><textarea id="description" name="description" maxLength={500} placeholder="輸入現場檢查重點" /></div>
              <div className="field full checkbox-row">
                <label><input name="isRequired" type="checkbox" defaultChecked />必要點</label>
                <label><input name="isCritical" type="checkbox" />重要點</label>
                <label><input name="photoRequired" type="checkbox" />要求照片</label>
                <label><input name="checklistRequired" type="checkbox" />要求檢查表</label>
                <label><input name="customerCanView" type="checkbox" defaultChecked />客戶可見</label>
              </div>
            </div>
            <div className="actions"><button className="button" type="submit" disabled={saving}>建立巡檢點</button></div>
          </form>
        </article>

        <article className="panel">
          <h2>巡檢點清單</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>點位</th><th>規則</th><th>狀態</th><th></th></tr></thead>
              <tbody>
                {points.map((point) => (
                  <tr key={point.id}>
                    <td><strong>{point.name}</strong><br /><span className="muted">{point.code} · {point.geofenceMeters}m</span></td>
                    <td>{point.isCritical ? <span className="badge warning">重要／必拍</span> : point.isRequired ? "必要點" : "選巡點"}</td>
                    <td><span className="badge success">{point.status}</span></td>
                    <td><button className="button ghost" type="button" onClick={() => addToRoute(point)}>加入路線</button></td>
                  </tr>
                ))}
                {points.length === 0 ? <tr><td colSpan={4} className="muted">尚無巡檢點。</td></tr> : null}
              </tbody>
            </table>
          </div>
        </article>
      </section>

      <section className="panel section">
        <div className="toolbar">
          <div><h2>路線編輯器</h2><p className="muted">發布後版本不可修改；任何點位、順序或規則異動均須建立新版本。</p></div>
          <span className="badge">新路線草稿</span>
        </div>

        <div className="form-grid">
          <div className="field"><label htmlFor="routeCode">路線代碼</label><input id="routeCode" value={routeCode} maxLength={50} onChange={(event) => setRouteCode(event.target.value)} /></div>
          <div className="field"><label htmlFor="routeName">路線名稱</label><input id="routeName" value={routeName} maxLength={120} onChange={(event) => setRouteName(event.target.value)} /></div>
          <div className="field"><label htmlFor="shiftPeriod">適用班段</label><select id="shiftPeriod" value={shiftPeriod} onChange={(event) => setShiftPeriod(event.target.value as ShiftPeriod)}><option value="DAY">日班</option><option value="NIGHT">夜班</option><option value="CUSTOM">自訂時段</option></select></div>
          <div className="field"><label htmlFor="patrolRounds">每班巡檢輪次</label><input id="patrolRounds" type="number" min="1" max="24" value={patrolRounds} onChange={(event) => setPatrolRounds(Number(event.target.value))} /></div>
          <div className="field full checkbox-row"><label><input type="checkbox" checked={ordered} onChange={(event) => setOrdered(event.target.checked)} />固定順序巡檢</label></div>
        </div>

        <div className="route-list section">
          {routeItems.map((item, index) => (
            <div className="route-item" key={item.id}>
              <span className="sequence">{item.sequence}</span>
              <div><strong>{item.name}</strong><br /><span className="muted">{item.code}{item.isCritical ? " · 重要點 · 必拍" : ""}</span></div>
              <div className="actions">
                <button className="button ghost" type="button" disabled={index === 0} onClick={() => moveRouteItem(index, -1)} aria-label={`上移 ${item.name}`}>↑</button>
                <button className="button ghost" type="button" disabled={index === routeItems.length - 1} onClick={() => moveRouteItem(index, 1)} aria-label={`下移 ${item.name}`}>↓</button>
                <button className="button danger" type="button" onClick={() => removeRouteItem(item.id)}>移除</button>
              </div>
            </div>
          ))}
          {routeItems.length === 0 ? <div className="muted">請從巡檢點清單加入路線。</div> : null}
        </div>
        <div className="actions">
          <button className="button secondary" type="button" disabled={saving} onClick={() => saveRoute(false)}>建立 V1 草稿</button>
          <button className="button" type="button" disabled={saving} onClick={() => saveRoute(true)}>建立並發布 V1</button>
        </div>
      </section>
    </>
  );
}
