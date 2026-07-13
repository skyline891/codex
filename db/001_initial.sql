CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE patrol_point_status AS ENUM ('DRAFT', 'ACTIVE', 'SUSPENDED', 'MAINTENANCE', 'RETIRED');
CREATE TYPE route_version_status AS ENUM ('DRAFT', 'PUBLISHED', 'RETIRED');

CREATE TABLE customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES customers(id),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  address text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  default_geofence_meters integer NOT NULL DEFAULT 150 CHECK (default_geofence_meters > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE site_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  parent_id uuid REFERENCES site_areas(id),
  code text NOT NULL,
  name text NOT NULL,
  area_type text NOT NULL DEFAULT 'AREA',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_id, code)
);

CREATE TABLE patrol_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  area_id uuid REFERENCES site_areas(id),
  code text NOT NULL,
  name text NOT NULL,
  description text,
  opaque_token uuid NOT NULL DEFAULT gen_random_uuid() UNIQUE,
  latitude numeric(9,6),
  longitude numeric(9,6),
  geofence_meters integer NOT NULL DEFAULT 100 CHECK (geofence_meters > 0),
  is_required boolean NOT NULL DEFAULT true,
  is_critical boolean NOT NULL DEFAULT false,
  photo_required boolean NOT NULL DEFAULT false,
  checklist_required boolean NOT NULL DEFAULT false,
  customer_can_view boolean NOT NULL DEFAULT true,
  status patrol_point_status NOT NULL DEFAULT 'DRAFT',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  retired_at timestamptz,
  CHECK (NOT is_critical OR photo_required),
  UNIQUE (site_id, code)
);

CREATE TABLE route_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES sites(id),
  code text NOT NULL,
  name text NOT NULL,
  shift_period text NOT NULL CHECK (shift_period IN ('DAY', 'NIGHT', 'CUSTOM')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (site_id, code)
);

CREATE TABLE route_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route_template_id uuid NOT NULL REFERENCES route_templates(id),
  version integer NOT NULL CHECK (version > 0),
  status route_version_status NOT NULL DEFAULT 'DRAFT',
  patrol_rounds integer NOT NULL DEFAULT 1 CHECK (patrol_rounds > 0),
  ordered boolean NOT NULL DEFAULT true,
  effective_from timestamptz,
  published_at timestamptz,
  published_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (route_template_id, version),
  CHECK ((status = 'PUBLISHED' AND published_at IS NOT NULL) OR status <> 'PUBLISHED')
);

CREATE TABLE route_version_points (
  route_version_id uuid NOT NULL REFERENCES route_versions(id) ON DELETE CASCADE,
  patrol_point_id uuid NOT NULL REFERENCES patrol_points(id),
  sequence integer NOT NULL CHECK (sequence > 0),
  is_required boolean NOT NULL DEFAULT true,
  is_critical boolean NOT NULL DEFAULT false,
  photo_required boolean NOT NULL DEFAULT false,
  window_start time,
  window_end time,
  min_travel_seconds integer CHECK (min_travel_seconds IS NULL OR min_travel_seconds >= 0),
  max_travel_seconds integer CHECK (max_travel_seconds IS NULL OR max_travel_seconds >= 0),
  PRIMARY KEY (route_version_id, patrol_point_id),
  UNIQUE (route_version_id, sequence),
  CHECK (NOT is_critical OR photo_required)
);

CREATE TABLE audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  before_value jsonb,
  after_value jsonb,
  reason text,
  ip_address inet,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX patrol_points_site_status_idx ON patrol_points(site_id, status);
CREATE INDEX route_templates_site_idx ON route_templates(site_id);
CREATE INDEX route_versions_template_status_idx ON route_versions(route_template_id, status);
CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type, entity_id, occurred_at DESC);

-- 已發布路線版本不可再修改或刪除。
CREATE OR REPLACE FUNCTION protect_published_route_version() RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'PUBLISHED' THEN
    RAISE EXCEPTION 'Published route versions are immutable';
  END IF;
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER route_versions_immutable
BEFORE UPDATE OR DELETE ON route_versions
FOR EACH ROW EXECUTE FUNCTION protect_published_route_version();

CREATE OR REPLACE FUNCTION protect_published_route_points() RETURNS trigger AS $$
DECLARE
  old_version_status route_version_status;
  new_version_status route_version_status;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT status INTO old_version_status
    FROM route_versions
    WHERE id = OLD.route_version_id;

    IF old_version_status = 'PUBLISHED' THEN
      RAISE EXCEPTION 'Points in a published route version are immutable';
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT status INTO new_version_status
    FROM route_versions
    WHERE id = NEW.route_version_id;

    IF new_version_status = 'PUBLISHED' THEN
      RAISE EXCEPTION 'Points in a published route version are immutable';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER route_version_points_immutable
BEFORE INSERT OR UPDATE OR DELETE ON route_version_points
FOR EACH ROW EXECUTE FUNCTION protect_published_route_points();
