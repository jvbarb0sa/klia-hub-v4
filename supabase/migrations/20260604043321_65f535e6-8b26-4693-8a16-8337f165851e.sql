
-- 1) Restrict payment-proofs SELECT to internal users only
DROP POLICY IF EXISTS "Users view accessible payment proofs" ON storage.objects;
CREATE POLICY "Internal users view payment proofs"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'payment-proofs'
  AND public.has_role(auth.uid(), 'internal'::public.app_role)
);

-- 2) Remove financial tables from Realtime publication to prevent broadcast to clients
ALTER PUBLICATION supabase_realtime DROP TABLE public.costs;
ALTER PUBLICATION supabase_realtime DROP TABLE public.payments;
ALTER PUBLICATION supabase_realtime DROP TABLE public.installments;

-- 3) Explicitly deny UPDATE/DELETE on social_creative_versions (versions are immutable)
CREATE POLICY "Deny update on social_creative_versions"
ON public.social_creative_versions
AS RESTRICTIVE
FOR UPDATE
TO authenticated
USING (false)
WITH CHECK (false);

CREATE POLICY "Deny delete on social_creative_versions"
ON public.social_creative_versions
AS RESTRICTIVE
FOR DELETE
TO authenticated
USING (false);
