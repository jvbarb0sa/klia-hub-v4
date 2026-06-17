import { useAuth } from '@/components/AuthProvider';
import { motion } from 'framer-motion';

import { useProjectStore } from '@/stores/projectStore';
import { DocumentList } from '@/components/DocumentList';
import { LoadingState } from '@/components/loading/LoadingState';
import { AddDocumentDialog } from '@/components/AddDocumentDialog';
import { useState, useMemo, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Upload, Search, FileText, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';


const container = {
  animate: { transition: { staggerChildren: 0.02 } },
};
const fadeUp = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' } },
};

const ClientDocuments = () => {
  const { user } = useAuth();
  const { documents, projects } = useProjectStore();
  const clientProjects = projects;
  const clientProjectIds = clientProjects.map(p => p.id);
  const clientDocuments = documents.filter(d => clientProjectIds.includes(d.projectId));
  const [ready, setReady] = useState(false);
  const [hasNDA, setHasNDA] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 120);
    if (localStorage.getItem(`nda_signed_${user?.id}`)) {
      setHasNDA(true);
    }
    return () => clearTimeout(t);
  }, [user?.id]);


  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);

  const types = ['all', 'contract', 'technical', 'report', 'photo', 'other'] as const;
  const typeLabels: Record<string, string> = { all: 'Todos', contract: 'Contratos', technical: 'Técnicos', report: 'Relatórios', photo: 'Fotos', other: 'Outros' };
  const typeCounts: Record<string, number> = {
    all: clientDocuments.length,
    contract: clientDocuments.filter(d => d.type === 'contract').length,
    technical: clientDocuments.filter(d => d.type === 'technical').length,
    report: clientDocuments.filter(d => d.type === 'report').length,
    photo: clientDocuments.filter(d => d.type === 'photo').length,
    other: clientDocuments.filter(d => d.type === 'other').length,
  };

  const visibleTypes = types.filter(t => t === 'all' || typeCounts[t] > 0);

  const filtered = useMemo(() => {
    let docs = filter === 'all' ? clientDocuments : clientDocuments.filter(d => d.type === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      docs = docs.filter(d => d.name.toLowerCase().includes(q));
    }
    return docs;
  }, [clientDocuments, filter, search]);

  if (!ready) return <LoadingState variant="table" audience="client" />;

  if (!hasNDA) {
    return (
      <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
        <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
          <motion.header {...fadeUp} className="flex items-baseline justify-between gap-4 flex-wrap">
            <div className="min-w-0">
              <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Documentos</h1>
              <p className="text-[11px] text-muted-foreground mt-1">Acesso protegido</p>
            </div>
          </motion.header>
        </div>

        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-5 pb-24 md:pb-8">
          <motion.div {...fadeUp} transition={{ delay: 0.05 }} className="flex-1 flex flex-col items-center justify-center">
            <div className="flex flex-col items-center justify-center border border-dashed border-amber-500/30 bg-amber-500/5 rounded-[12px] py-16 text-center px-4 w-full max-w-lg mx-auto">
              <div className="h-16 w-16 bg-amber-500/20 rounded-full flex items-center justify-center mb-4">
                <ShieldAlert className="h-8 w-8 text-amber-600 dark:text-amber-500" />
              </div>
              <p className="text-[15px] font-semibold text-foreground mb-1">
                Acesso Restrito
              </p>
              <p className="text-[13px] text-muted-foreground max-w-[360px] mx-auto leading-relaxed mb-6">
                Para visualizar e baixar documentos técnicos e contratos, é necessário assinar o Termo de Confidencialidade (NDA) da KL Engenharia.
              </p>
              <Button asChild className="h-10 sm:h-8 gap-1.5" variant="default">
                <Link to="/client/nda">
                  <FileText className="h-3.5 w-3.5" />
                  Ver Termo e Assinar
                </Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  return (

    <div className="flex-1 flex flex-col w-full h-full overflow-hidden bg-background">
      <div className="flex-shrink-0 px-5 md:px-7 pt-5 pb-4 border-b border-border bg-card">
        <motion.header {...fadeUp} className="flex items-baseline justify-between gap-4 flex-wrap">
          <div className="min-w-0">
          <h1 className="text-[28px] font-semibold tracking-[-0.02em] leading-none text-foreground">Documentos</h1>
          <p className="text-[11px] text-muted-foreground mt-1">
            {clientDocuments.length} {clientDocuments.length === 1 ? 'arquivo' : 'arquivos'} · {clientProjects.length} {clientProjects.length === 1 ? 'projeto' : 'projetos'}
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => setOpen(true)}
          className="gap-1.5 h-10 sm:h-8 text-[11px] font-semibold uppercase tracking-wider rounded-[6px]"
        >
          <Upload className="h-3.5 w-3.5" />
          Enviar
        </Button>
        </motion.header>
      </div>

      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto px-5 md:px-7 py-5 gap-5 pb-24 md:pb-8">
        <motion.div variants={container} initial="initial" animate="animate" className="flex flex-col gap-4">
          {/* Toolbar: search + segmented filter */}
        <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative w-full sm:max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/70" />
            <Input
              placeholder="Buscar documento…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 h-11 text-[16px] md:h-10 sm:h-8 md:text-[13px] bg-card border-border placeholder:text-muted-foreground/60 rounded-[6px]"
            />
          </div>
          <div
            role="tablist"
            className="flex flex-wrap items-center gap-1 p-0.5 bg-secondary/60 border border-border rounded-[6px] self-start sm:self-auto sm:inline-flex sm:flex-nowrap sm:h-10 sm:h-8"
          >
            {visibleTypes.map((t) => {
              const active = filter === t;
              return (
                <button
                  key={t}
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(t)}
                  className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[4px] text-[12px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-card text-foreground border border-border'
                      : 'text-muted-foreground hover:text-foreground border border-transparent'
                  }`}
                >
                  {typeLabels[t]}
                  <span className={`tabular-nums text-[10px] ${active ? 'text-muted-foreground' : 'text-muted-foreground/60'}`}>
                    {typeCounts[t]}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Document list or empty state */}
        <motion.div variants={fadeUp}>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center border border-dashed border-border bg-card/30 rounded-[12px] py-16 text-center px-4">
              <div className="h-16 w-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
                <FileText className="h-8 w-8 text-muted-foreground/60" />
              </div>
              <p className="text-[15px] font-semibold text-foreground mb-1">
                {search || filter !== 'all' ? 'Nenhum documento encontrado' : 'Nenhum documento disponível'}
              </p>
              <p className="text-[13px] text-muted-foreground max-w-[360px] mx-auto leading-relaxed">
                {search || filter !== 'all'
                  ? 'Tente ajustar os filtros ou os termos da busca.'
                  : 'Todos os contratos e relatórios técnicos do seu projeto aparecerão aqui.'}
              </p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-[6px] overflow-hidden">
              <DocumentList documents={filtered} canDelete={false} />
            </div>
          )}
          </motion.div>
        </motion.div>
      </div>

      <AddDocumentDialog
        open={open}
        onOpenChange={setOpen}
        projectId={clientProjects[0]?.id || ''}
      />
    </div>
  );
};

export default ClientDocuments;
