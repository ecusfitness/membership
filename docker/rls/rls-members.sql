-- Run against the `members` database after tables exist (e.g. after first app boot with synchronize).
-- Application must set: SET app.tenant_id = '<uuid>' per session, or use SET LOCAL in a transaction.

ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE member_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_members ON members
  USING ("tenantId"::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_groups ON groups
  USING ("tenantId"::text = current_setting('app.tenant_id', true));

CREATE POLICY tenant_isolation_member_groups ON member_groups
  USING (
    EXISTS (
      SELECT 1 FROM members m
      WHERE m.id = "member_groups"."memberId"
        AND m."tenantId"::text = current_setting('app.tenant_id', true)
    )
  );
