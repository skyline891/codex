-- Local development seed data. Never enable in production.

INSERT INTO customers (id, code, name)
VALUES ('01111111-1111-4111-8111-111111111111', 'DEMO-CUSTOMER', '示範客戶')
ON CONFLICT DO NOTHING;

INSERT INTO sites (id, customer_id, code, name, address)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  '01111111-1111-4111-8111-111111111111',
  'DEMO-SITE',
  '信義商辦',
  '台北市信義區示範地址'
)
ON CONFLICT DO NOTHING;

INSERT INTO patrol_points (
  id, site_id, code, name, geofence_meters, is_required,
  is_critical, photo_required, customer_can_view, status
) VALUES
  ('21111111-1111-4111-8111-111111111111', '11111111-1111-4111-8111-111111111111', 'GATE', '大門入口', 80, true, false, false, true, 'ACTIVE'),
  ('21111111-1111-4111-8111-111111111112', '11111111-1111-4111-8111-111111111111', 'PUMP', '消防泵浦室', 60, true, true, true, true, 'ACTIVE'),
  ('21111111-1111-4111-8111-111111111113', '11111111-1111-4111-8111-111111111111', 'ROOF', '頂樓水塔', 100, true, true, true, true, 'ACTIVE')
ON CONFLICT DO NOTHING;
