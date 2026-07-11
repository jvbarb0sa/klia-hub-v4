
CREATE TABLE public.login_failure_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_hash text NOT NULL,
  failure_count integer NOT NULL CHECK (failure_count > 0),
  window_start timestamptz NOT NULL,
  window_end timestamptz NOT NULL DEFAULT now(),
  ip inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.login_failure_log TO authenticated;
GRANT ALL ON public.login_failure_log TO service_role;

CREATE INDEX idx_login_failure_log_email_hash_created ON public.login_failure_log (email_hash, created_at DESC);
CREATE INDEX idx_login_failure_log_created ON public.login_failure_log (created_at DESC);

ALTER TABLE public.login_failure_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Internal users can view login failure log"
  ON public.login_failure_log FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'internal'::app_role));
