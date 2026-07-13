import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { isNextResponse, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const createPatrolPointSchema = z.object({
  siteId: z.string().uuid(),
  code: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().default(""),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  geofenceMeters: z.number().int().min(10).max(5000).default(100),
  isRequired: z.boolean().default(true),
  isCritical: z.boolean().default(false),
  photoRequired: z.boolean().default(false),
  checklistRequired: z.boolean().default(false),
  customerCanView: z.boolean().default(true),
});

export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT id, site_id, code, name, description, geofence_meters,
             is_required, is_critical, photo_required, checklist_required,
             customer_can_view, status, created_at
      FROM patrol_points
      WHERE status <> 'RETIRED'
      ORDER BY created_at DESC
      LIMIT 500
    `;
    return NextResponse.json({ data: rows });
  } catch (error) {
    console.error("Unable to list patrol points", error);
    return NextResponse.json({ error: "DATABASE_UNAVAILABLE" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (isNextResponse(body)) return body;

  const parsed = createPatrolPointSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;
  if (input.isCritical && !input.photoRequired) {
    return NextResponse.json({ error: "CRITICAL_POINT_REQUIRES_PHOTO" }, { status: 400 });
  }

  try {
    const sql = getDb();
    const row = await sql.begin(async (tx) => {
      const [created] = await tx`
        INSERT INTO patrol_points (
          site_id, code, name, description, latitude, longitude, geofence_meters,
          is_required, is_critical, photo_required, checklist_required,
          customer_can_view, status
        ) VALUES (
          ${input.siteId}, ${input.code}, ${input.name}, ${input.description},
          ${input.latitude ?? null}, ${input.longitude ?? null}, ${input.geofenceMeters},
          ${input.isRequired}, ${input.isCritical}, ${input.photoRequired},
          ${input.checklistRequired}, ${input.customerCanView}, 'ACTIVE'
        )
        RETURNING *
      `;

      await tx`
        INSERT INTO audit_logs (action, entity_type, entity_id, after_value, reason)
        VALUES ('CREATE', 'PATROL_POINT', ${created.id}, ${tx.json(created)}, 'Created through admin API')
      `;

      return created;
    });

    return NextResponse.json({ data: row }, { status: 201 });
  } catch (error) {
    const postgresCode = typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : undefined;
    if (postgresCode === "23505") {
      return NextResponse.json({ error: "PATROL_POINT_CODE_ALREADY_EXISTS" }, { status: 409 });
    }

    console.error("Unable to create patrol point", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
