DROP POLICY IF EXISTS "Public read access to questions" ON public.enem_tutor;
REVOKE SELECT ON public.enem_tutor FROM anon;
CREATE POLICY "Signed-in students read questions" ON public.enem_tutor FOR SELECT TO authenticated USING ((select auth.uid()) IS NOT NULL);