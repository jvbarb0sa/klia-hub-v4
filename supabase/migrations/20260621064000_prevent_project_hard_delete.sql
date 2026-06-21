-- Migration para proibir a exclusão de Obras/Projetos e não causar perda de Mídia 
-- evitando a síndrome dos "arquivos órfãos" no Storage.

CREATE OR REPLACE FUNCTION public.prevent_project_deletion()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'A exclusão física de projetos está desativada na API por questões de conformidade (Compliance Mídia). Altere o status do projeto para arquivado/pausado em vez de excluí-lo, ou use Soft-Delete.';
    RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS protect_projects ON public.projects;
CREATE TRIGGER protect_projects
BEFORE DELETE ON public.projects
FOR EACH ROW
EXECUTE FUNCTION public.prevent_project_deletion();
