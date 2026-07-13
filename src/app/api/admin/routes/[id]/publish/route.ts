import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { z } from "zod";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = z.string().uuid().safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "INVALID_ROUTE_VERSION_ID" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const result = await sql.begin(async (tx) => {
      const [version] = await tx`
        SELECT *
        FROM route_versions
        WHERE id = ${parsedId.data}
        FOR UPDATE
      `;

      if (!version) return { kind: "not-found" as const };
      if (version.status !== "DRAFT") return { kind: "invalid-state" as const, status: version.status };

      const [pointCountRow] = await tx`
        SELECT count(*)::int AS point_count
        FROM route_version_points
        WHERE route_version_id = ${parsedId.data}
      `;
      if (pointCountRow.pointCount < 1) return { kind: "empty-route" as const };

      const [published] = await tx`
        UPDATE route_versions
        SET status = 'PUBLISHED', published_at = now()
        WHERE id = ${parsedId.data}
        RETURNING *
      `;
      await tx`
        INSERT INTO audit_logs (action, entity_type, entity_id, after_value, reason)
        VALUES ('PUBLISH', 'ROUTE_VERSION', ${parsedId.data}, ${tx.json(published)}, 'Published through admin API')
      `;
      return { kind: "published" as const, published };
    });

    if (result.kind === "not-found") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    if (result.kind === "invalid-state") return NextResponse.json({ error: "ROUTE_NOT_DRAFT", status: result.status }, { status: 409 });
    if (result.kind === "empty-route") return NextResponse.json({ error: "ROUTE_HAS_NO_POINTS" }, { status: 400 });
    return NextResponse.json({ data: result.published });
  } catch (error) {
    console.error("Unable to publish route", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
