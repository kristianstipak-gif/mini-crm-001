-- Keep public form submissions exclusively on the validated SECURITY DEFINER RPC.
-- The browser admin uses SELECT/UPDATE/DELETE on CRM records after is_admin() succeeds.
REVOKE ALL PRIVILEGES ON TABLE public.profiles, public.customers, public.inquiries FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.profiles, public.customers, public.inquiries FROM authenticated;

GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.customers TO authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.inquiries TO authenticated;
