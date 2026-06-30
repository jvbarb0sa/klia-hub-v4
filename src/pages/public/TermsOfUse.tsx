import { Scale, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";

export default function TermsOfUse() {
  return (
    <div className="h-full w-full overflow-y-auto bg-background pt-24 pb-24">
      <div className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="space-y-4 text-center mb-16">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl mb-4">
            <Scale className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Termos de Uso
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Última atualização: {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-10">
          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <CheckCircle className="w-6 h-6 text-primary" />
              1. Aceitação dos Termos
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Ao acessar e utilizar os serviços da plataforma KLIA HUB, você concorda em cumprir e ficar 
                vinculado aos presentes Termos de Uso. Caso não concorde com qualquer disposição aqui estabelecida, 
                recomendamos que suspenda imediatamente o uso da plataforma.
              </p>
            </div>
          </section>

          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <FileText className="w-6 h-6 text-primary" />
              2. Regras de Utilização
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Nossos serviços são oferecidos predominantemente para fins corporativos (B2B). 
                Ao utilizar a plataforma, você se compromete a:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li>Fornecer informações cadastrais precisas, atualizadas e completas.</li>
                <li>Manter a confidencialidade de suas credenciais de acesso (login e senha).</li>
                <li>Não utilizar a plataforma para atividades ilícitas, fraudulentas ou que violem direitos de terceiros.</li>
                <li>Não tentar comprometer a segurança, integridade ou disponibilidade de nossos sistemas.</li>
              </ul>
            </div>
          </section>

          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <AlertCircle className="w-6 h-6 text-primary" />
              3. Propriedade Intelectual
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Todos os direitos, incluindo direitos autorais, marcas registradas e outros direitos de propriedade 
                intelectual relacionados ao conteúdo, design e código-fonte da plataforma, pertencem 
                exclusivamente à KLIA HUB ou aos seus licenciadores.
              </p>
              <p>
                É estritamente proibida a cópia, modificação, distribuição ou reprodução não autorizada de qualquer 
                parte dos nossos serviços.
              </p>
            </div>
          </section>

          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <Scale className="w-6 h-6 text-primary" />
              4. Limitação de Responsabilidade
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Em nenhuma circunstância a plataforma será responsável por danos indiretos, incidentais, 
                especiais, consequenciais ou punitivos decorrentes do seu uso ou incapacidade de usar o serviço.
              </p>
              <p>
                Nós nos esforçamos para garantir o uptime e a integridade da plataforma, mas não garantimos que 
                o serviço será ininterrupto, livre de erros ou totalmente imune a ataques cibernéticos imprevistos.
              </p>
              <div className="mt-6 p-4 bg-muted/50 rounded-lg border border-border/50 text-sm">
                Para informações sobre como tratamos seus dados pessoais de acordo com a LGPD, acesse nossa{" "}
                <Link to="/politica-de-privacidade" className="text-foreground font-medium underline underline-offset-4 decoration-border hover:decoration-primary transition-colors">
                  Política de Privacidade
                </Link>.
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
