
CREATE OR REPLACE FUNCTION public.prevent_privileged_profile_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow service_role and internal admins to change privileged fields
  IF auth.role() = 'service_role' OR public.has_role(auth.uid(), 'internal'::app_role) THEN
    RETURN NEW;
  END IF;

  -- For everyone else, preserve privileged columns from OLD
  NEW.social_hub_access := OLD.social_hub_access;
  NEW.nda_signed := OLD.nda_signed;
  NEW.nda_signed_at := OLD.nda_signed_at;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS prevent_privileged_profile_self_update ON public.profiles;
CREATE TRIGGER prevent_privileged_profile_self_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_privileged_profile_self_update();
