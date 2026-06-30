import { ShieldAlert, Download, Trash2, Edit3, Mail } from "lucide-react";

export default function LgpdRights() {
  const mailToUrl = "mailto:privacidade@kliahub.com?subject=LGPD%20-%20Solicitação%20do%20Titular&body=Olá,%20gostaria%20de%20exercer%20meus%20direitos%20como%20titular%20de%20dados.%0A%0AMeu%20nome:%0AMeu%20e-mail%20cadastrado:%0A%0ADesejo:%20[Descreva%20sua%20solicitação%20aqui:%20Exportar%20dados,%20Excluir%20conta,%20Corrigir%20informações,%20etc]";

  return (
    <div className="h-full w-full overflow-y-auto bg-background pt-24 pb-24">
      <div className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="space-y-4 text-center mb-16">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl mb-4">
            <ShieldAlert className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Seus Direitos LGPD
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Portal exclusivo para exercício dos direitos do titular dos dados, conforme exigido pelo 
            Artigo 18 da Lei Geral de Proteção de Dados (Lei nº 13.709/2018).
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Download className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Exportar Dados</h3>
            <p className="text-sm text-muted-foreground">
              Solicite uma cópia de todos os seus dados pessoais armazenados em nossos sistemas num formato estruturado.
            </p>
          </div>

          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Trash2 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Excluir Dados</h3>
            <p className="text-sm text-muted-foreground">
              Exerça o direito ao esquecimento e solicite a exclusão da sua conta e de dados não necessários para obrigações legais.
            </p>
          </div>

          <div className="bg-card border border-border p-6 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Edit3 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Corrigir Dados</h3>
            <p className="text-sm text-muted-foreground">
              Atualize ou retifique informações imprecisas, incompletas ou desatualizadas em seu cadastro.
            </p>
          </div>
        </div>

        <div className="bg-muted/30 border border-border/50 p-8 rounded-2xl">
          <h2 className="text-2xl font-semibold text-foreground mb-4">Como abrir sua solicitação?</h2>
          <div className="space-y-4 text-muted-foreground text-sm leading-relaxed mb-8">
            <p>
              Para garantir a sua segurança e evitar acesso não autorizado, todas as solicitações são analisadas pelo nosso 
              Encarregado de Proteção de Dados (DPO). Retornaremos com um protocolo e o andamento da sua solicitação em 
              até <strong>15 dias úteis</strong>.
            </p>
            <p>
              Lembre-se: é essencial que você envie a solicitação a partir do mesmo endereço de e-mail utilizado no cadastro 
              para validarmos sua identidade.
            </p>
          </div>

          <a 
            href={mailToUrl}
            className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 h-12 px-8 rounded-lg font-medium transition-colors w-full sm:w-auto"
          >
            <Mail className="w-5 h-5" />
            Abrir Solicitação por E-mail
          </a>
        </div>
      </div>
    </div>
  );
}
