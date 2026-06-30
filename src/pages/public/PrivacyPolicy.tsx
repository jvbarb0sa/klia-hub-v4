import { Shield, Mail, Lock, Server, FileText } from "lucide-react";

export default function PrivacyPolicy() {
  return (
    <div className="h-full w-full overflow-y-auto bg-background pt-24 pb-24">
      <div className="max-w-4xl mx-auto px-4 py-16 sm:px-6 lg:px-8">
        <div className="space-y-4 text-center mb-16">
          <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Política de Privacidade
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Última atualização: {new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-10">
          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <FileText className="w-6 h-6 text-primary" />
              1. Coleta e Uso de Dados
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Em conformidade com a Lei Geral de Proteção de Dados Pessoais (LGPD - Lei nº 13.709/2018), 
                nós coletamos e processamos seus dados pessoais de forma transparente e apenas quando necessário 
                para fornecer nossos serviços ou mediante seu consentimento expresso.
              </p>
              <h3 className="text-lg font-medium text-foreground mt-6">Dados Coletados:</h3>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Dados de Identificação:</strong> Nome, e-mail, telefone (para criação de conta).</li>
                <li><strong>Dados Financeiros:</strong> Informações de faturamento processadas através de gateways seguros.</li>
                <li><strong>Dados de Navegação (Cookies):</strong> Endereço IP, tipo de navegador e páginas acessadas, com a finalidade de segurança e melhoria de desempenho.</li>
              </ul>
            </div>
          </section>

          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <Server className="w-6 h-6 text-primary" />
              2. Armazenamento e Transferência Internacional
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Para garantir a alta disponibilidade e segurança, seus dados podem ser processados em servidores 
                localizados fora do Brasil (ex: infraestrutura em nuvem nos EUA ou União Europeia). 
              </p>
              <p>
                A transferência internacional é realizada apenas para países com grau de proteção de dados adequado 
                ou mediante salvaguardas contratuais rigorosas (Cláusulas Contratuais Padrão), conforme exigido 
                pela LGPD e resoluções da ANPD.
              </p>
            </div>
          </section>

          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <Lock className="w-6 h-6 text-primary" />
              3. Minimização e Retenção
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                Adotamos o princípio da minimização: coletamos apenas os dados estritamente necessários para a execução dos serviços. 
              </p>
              <p>
                Seus dados serão mantidos pelo tempo necessário para cumprir as finalidades descritas nesta política, 
                ou para o cumprimento de obrigações legais e regulatórias (ex: registros fiscais retidos por 5 anos).
                Após o período legal, os dados serão eliminados ou anonimizados de forma segura.
              </p>
            </div>
          </section>

          <section className="bg-card border border-border p-8 rounded-2xl shadow-sm">
            <h2 className="text-2xl font-semibold text-foreground flex items-center gap-3 mb-4">
              <Mail className="w-6 h-6 text-primary" />
              4. Seus Direitos (Titular dos Dados)
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              <p>
                A LGPD garante a você os seguintes direitos: confirmação de tratamento, acesso, correção, anonimização, 
                portabilidade, e eliminação dos dados. Você também pode revogar seu consentimento a qualquer momento.
              </p>
              <div className="mt-6 bg-muted/50 p-6 rounded-xl border border-border/50">
                <h3 className="text-base font-semibold text-foreground mb-2">Contato do Encarregado de Dados (DPO)</h3>
                <p className="text-sm">
                  Para exercer seus direitos, dúvidas ou reclamações, entre em contato com nosso Encarregado de Proteção de Dados:
                </p>
                <div className="mt-4 flex items-center gap-3 text-foreground font-medium">
                  <Mail className="w-5 h-5 text-primary" />
                  <a href="mailto:privacidade@kliahub.com" className="hover:text-primary transition-colors">
                    privacidade@kliahub.com
                  </a>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
