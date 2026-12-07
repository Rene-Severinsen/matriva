-- History retrieved directly from Apple may have no local billing_event row.
-- Preserve the existing audit boundary without persisting another raw payload.
alter table billing_payload_access_audit
  alter column billing_event_id drop not null,
  add column access_source text not null default 'billing_event',
  add column environment text,
  add column original_transaction_id text;

alter table billing_payload_access_audit
  add constraint billing_payload_access_audit_source_shape check (
    (access_source = 'billing_event' and billing_event_id is not null)
    or (access_source = 'apple_history' and billing_event_id is null
      and environment is not null and environment in ('sandbox', 'production')
      and original_transaction_id is not null)
  );

create index billing_payload_access_audit_target_idx
  on billing_payload_access_audit (target_user_id, created_at desc);
