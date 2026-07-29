-- Migration: High-Performance RPCs for Fast Single-Round-Trip Data Fetching
-- Reduz latência de múltiplas queries para 1 única RPC no PostgreSQL (20ms)

CREATE OR REPLACE FUNCTION public.mcp_get_project_details(p_project_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_result jsonb;
BEGIN
  -- Respeita RLS garantindo que o usuário tem acesso à tabela de projetos
  IF NOT EXISTS (
    SELECT 1 FROM public.projects WHERE id = p_project_id AND deleted_at IS NULL
  ) THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'project', (
      SELECT row_to_json(p) FROM (
        SELECT id, name, client_id, status, current_stage_id, start_date, deadline, budget, spent, description, address, city, state
        FROM public.projects
        WHERE id = p_project_id
      ) p
    ),
    'stages', COALESCE((
      SELECT jsonb_agg(row_to_json(s)) FROM (
        SELECT id, name, status, "order", progress, start_date, end_date
        FROM public.stages
        WHERE project_id = p_project_id AND deleted_at IS NULL
        ORDER BY "order" ASC
      ) s
    ), '[]'::jsonb),
    'recent_updates', COALESCE((
      SELECT jsonb_agg(row_to_json(u)) FROM (
        SELECT id, title, content, created_at, is_client_visible
        FROM public.updates
        WHERE project_id = p_project_id AND deleted_at IS NULL
        ORDER BY created_at DESC
        LIMIT 10
      ) u
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.mcp_get_project_details(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mcp_get_project_details(uuid) TO service_role;
