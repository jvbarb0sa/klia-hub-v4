
-- Auditoria para tabelas de uploads e integrações
DO $$
DECLARE
  t TEXT;
  tables TEXT[] := ARRAY[
    'project_photos',
    'tickets',
    'social_creative_assets',
    'social_creative_versions',
    'board_materials',
    'approvals',
    'stages',
    'updates',
    'calls',
    'purchase_orders',
    'purchase_items',
    'inventory_logs',
    'calendar_events'
  ];
BEGIN
  FOREACH t IN ARRAY tables LOOP
    IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = t) THEN
      EXECUTE format('DROP TRIGGER IF EXISTS audit_%I ON public.%I', t, t);
      EXECUTE format(
        'CREATE TRIGGER audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.fn_audit_log()',
        t, t
      );
    END IF;
  END LOOP;
END $$;
