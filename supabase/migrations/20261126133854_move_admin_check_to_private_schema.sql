CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$function$;

REVOKE ALL PRIVILEGES ON FUNCTION private.is_admin() FROM PUBLIC, anon;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

ALTER POLICY "Admins can delete customers" ON public.customers
  USING (private.is_admin());
ALTER POLICY "Admins can read customers" ON public.customers
  USING (private.is_admin());
ALTER POLICY "Admins can update customers" ON public.customers
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

ALTER POLICY "Admins can delete inquiries" ON public.inquiries
  USING (private.is_admin());
ALTER POLICY "Admins can read inquiries" ON public.inquiries
  USING (private.is_admin());
ALTER POLICY "Admins can update inquiries" ON public.inquiries
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

ALTER POLICY "Admins can read profiles" ON public.profiles
  USING (private.is_admin());

REVOKE ALL PRIVILEGES ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;
DROP FUNCTION public.is_admin();
