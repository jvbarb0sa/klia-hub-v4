-- Fix Privilege Escalation in handle_new_user trigger
-- Prevents a user from registering via the API and asserting the 'internal' role.
-- We enforce that any user signing up getting the 'internal' role is downgraded to 'client'.
-- 'internal' users must be promoted manually by administrators or via secure Edge Functions.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _requested_role text;
  _account_type app_role;
BEGIN
  _requested_role := NEW.raw_user_meta_data->>'account_type';

  IF _requested_role IS NULL THEN
    RAISE EXCEPTION 'account_type metadata is required';
  END IF;

  -- NEVER allow 'internal' to be set directly via user metadata in the trigger
  IF _requested_role = 'internal' THEN
    _account_type := 'client'::app_role;
  ELSE
    _account_type := _requested_role::app_role;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, _account_type);

  RETURN NEW;
END;
$function$;
