import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { validateRouteDraft } from "@/lib/patrol-domain";
import { isNextResponse, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const routePointSchema = z.object({
  patrolPointId: z.string().uuid(),
  sequence: z.number().int().positive(),
  isRequired: z.boolean().default(true),
  isCritical: z.boolean().default(false),
  photoRequired: z.boolean().default(false),
});

const createRouteSchema = z.object({
  siteId: z.string().uuid(),
  code: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(120),
  shiftPeriod: z.enum(["DAY", "NIGHT", "CUSTOM"]),
  patrolRounds: z.number().int().positive().max(24).default(1),
  ordered: z.boolean().default(true),
  points: z.array(routePointSchema).min(1),
});

export async function GET() {
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT rt.id, rt.site_id, rt.code, rt.name, rt.shift_period,
             rv.id AS route_version_id, rv.version, rv.status,
             rv.patrol_rounds, rv.ordered, rv.published_at,
             count(rvp.patrol_point_id)::int AS point_count
      FROM route_templates rt
      JOIN LATERAL (
        SELECT * FROM route_versions
        WHERE route_template_id = rt.id
        ORDER BY version DESC
        LIMIT 1
      ) rv ON true
      LEFT JOIN route_version_points rvp ON rvp.route_version_id = rv.id
      GROUP BY rt.id, rv.id
      ORDER BY rt.created_at DESC
      LIMIT 200
    `;
    return NextResponse.json({ data: rows });
  } catch (error) {
    console.error("Unable to list routes", error);
    return NextResponse.json({ error: "DATABASE_UNAVAILABLE" }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const body = await readJson(request);
  if (isNextResponse(body)) return body;

  const parsed = createRouteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR", details: parsed.error.flatten() }, { status: 400 });
  }

  const domainErrors = validateRouteDraft(parsed.data);
  if (domainErrors.length > 0) {
    return NextResponse.json({ error: "DOMAIN_VALIDATION_ERROR", details: domainErrors }, { status: 400 });
  }

  try {
    const sql = getDb();
    const result = await sql.begin(async (tx) => {
      const pointIds = parsed.data.points.map((point) => point.patrolPointId);
      const eligiblePoints = await tx`
        SELECT id, is_critical, photo_required
        FROM patrol_points
        WHERE site_id = ${parsed.data.siteId}
          AND status = 'ACTIVE'
          AND id = ANY(${pointIds}::uuid[])
      `;

      if (eligiblePoints.length !== pointIds.length) {
        throw new Error("ROUTE_POINT_NOT_ACTIVE_OR_OUTSIDE_SITE");
      }

      const pointById = new Map(eligiblePoints.map((point) => [String(point.id), point]));
      const resolvedPoints = parsed.data.points.map((point) => {
        const master = pointById.get(point.patrolPointId);
        if (!master) throw new Error("ROUTE_POINT_NOT_ACTIVE_OR_OUTSIDE_SITE");
        const isCritical = point.isCritical || Boolean(master.isCritical);
        return {
          ...point,
          isCritical,
          photoRequired: point.photoRequired || Boolean(master.photoRequired) || isCritical,
        };
      });

      const [template] = await tx`
        INSERT INTO route_templates (site_id, code, name, shift_period)
        VALUES (${parsed.data.siteId}, ${parsed.data.code}, ${parsed.data.name}, ${parsed.data.shiftPeriod})
        RETURNING *
      `;
      const [version] = await tx`
        INSERT INTO route_versions (route_template_id, version, status, patrol_rounds, ordered)
        VALUES (${template.id}, 1, 'DRAFT', ${parsed.data.patrolRounds}, ${parsed.data.ordered})
        RETURNING *
      `;

      for (const point of resolvedPoints) {
        await tx`
          INSERT INTO route_version_points (
            route_version_id, patrol_point_id, sequence, is_required,
            is_critical, photo_required
          ) VALUES (
            ${version.id}, ${point.patrolPointId}, ${point.sequence},
            ${point.isRequired}, ${point.isCritical}, ${point.photoRequired}
          )
        `;
      }

      await tx`
        INSERT INTO audit_logs (action, entity_type, entity_id, after_value, reason)
        VALUES (
          'CREATE_DRAFT', 'ROUTE_VERSION', ${version.id},
          ${tx.json({ template, version, points: resolvedPoints })},
          'Created through admin API'
        )
      `;

      return { template, version };
    });

    return NextResponse.json({ data: result }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "ROUTE_POINT_NOT_ACTIVE_OR_OUTSIDE_SITE") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const postgresCode = typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : undefined;
    if (postgresCode === "23505") {
      return NextResponse.json({ error: "ROUTE_CODE_ALREADY_EXISTS" }, { status: 409 });
    }

    console.error("Unable to create route", error);
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
