
-- Resumo Diário Operacional: destinatários e log de envios

CREATE TABLE public.daily_digest_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_digest_recipients TO authenticated;
GRANT ALL ON public.daily_digest_recipients TO service_role;

ALTER TABLE public.daily_digest_recipients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Internal users can view recipients"
  ON public.daily_digest_recipients FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can insert recipients"
  ON public.daily_digest_recipients FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can update recipients"
  ON public.daily_digest_recipients FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can delete recipients"
  ON public.daily_digest_recipients FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'internal'));

CREATE TRIGGER update_daily_digest_recipients_updated_at
  BEFORE UPDATE ON public.daily_digest_recipients
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


CREATE TABLE public.daily_digest_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  digest_date DATE NOT NULL,
  recipient_email TEXT NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT,
  summary JSONB,
  triggered_by TEXT NOT NULL DEFAULT 'cron',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX daily_digest_log_idempotency
  ON public.daily_digest_log (digest_date, recipient_email, triggered_by);

CREATE INDEX daily_digest_log_date ON public.daily_digest_log (digest_date DESC);

GRANT SELECT ON public.daily_digest_log TO authenticated;
GRANT ALL ON public.daily_digest_log TO service_role;

ALTER TABLE public.daily_digest_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Internal users can view digest log"
  ON public.daily_digest_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'internal'));


-- Configuração global do digest (single-row)
CREATE TABLE public.daily_digest_config (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  enabled BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

INSERT INTO public.daily_digest_config (id, enabled) VALUES (1, true);

GRANT SELECT, UPDATE ON public.daily_digest_config TO authenticated;
GRANT ALL ON public.daily_digest_config TO service_role;

ALTER TABLE public.daily_digest_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Internal users can view digest config"
  ON public.daily_digest_config FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'internal'));

CREATE POLICY "Internal users can update digest config"
  ON public.daily_digest_config FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'internal'));
