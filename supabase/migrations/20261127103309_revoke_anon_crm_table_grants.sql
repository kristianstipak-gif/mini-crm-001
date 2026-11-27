-- Explicitly remove inherited PUBLIC/anon table privileges from the new CRM data tables.
-- Authenticated users still pass through the table-specific RLS policies.
revoke all on table public.crm_tasks,public.communication_logs,public.crm_quotes,public.crm_attachments,public.crm_audit_logs from anon,public;

grant select,insert,update,delete on table public.crm_tasks to authenticated;
grant select,insert,update,delete on table public.communication_logs to authenticated;
grant select,insert,update,delete on table public.crm_quotes to authenticated;
grant select,insert,delete on table public.crm_attachments to authenticated;
grant select on table public.crm_audit_logs to authenticated;

revoke all on sequence public.crm_audit_logs_id_seq from anon,public;
grant usage,select on sequence public.crm_audit_logs_id_seq to authenticated;
