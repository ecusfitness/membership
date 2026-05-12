-- Run against the `memberships` database after tables exist.

ALTER TABLE membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE plan_access_windows ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_pauses ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_plans ON membership_plans
  USING ("tenantId"::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_windows ON plan_access_windows
  USING (
    EXISTS (
      SELECT 1 FROM membership_plans p
      WHERE p.id = "plan_access_windows"."planId"
        AND p."tenantId"::text = current_setting('app.tenant_id', true)
    )
  );

CREATE POLICY tenant_isolation_member_memberships ON member_memberships
  USING ("tenantId"::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_pauses ON membership_pauses
  USING (
    EXISTS (
      SELECT 1 FROM member_memberships mm
      WHERE mm.id = "membership_pauses"."membershipId"
        AND mm."tenantId"::text = current_setting('app.tenant_id', true)
    )
  );
