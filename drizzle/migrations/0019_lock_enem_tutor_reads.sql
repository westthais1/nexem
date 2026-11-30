DROP POLICY IF EXISTS "Signed-in students read questions" ON public.enem_tutor;
REVOKE ALL ON public.enem_tutor FROM anon, authenticated;
GRANT ALL ON public.enem_tutor TO service_role;