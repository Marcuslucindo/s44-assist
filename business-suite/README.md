# S44 Assist Business Suite

Tecnologia que resolve.

## Executar

- Node.js 22.13 ou mais recente (recomendado Node.js LTS) e npm.
- `npm ci` instala as dependências.
- `npm run dev` abre a demonstração Vite com dados fictícios. Alterações ficam no navegador.
- `npm test` verifica validações, vínculos no esquema SQLite e segurança da renderização pública.
- `npm run build` verifica TypeScript e gera a interface em `dist/`.
- `npx wrangler d1 migrations apply DB --local` prepara o D1 local.
- `npm run preview:worker` executa o Worker com as rotas reais e os arquivos compilados.

## Arquitetura

A aplicação usa React, Vite e TypeScript. Cloudflare Workers serve os arquivos e a API. D1 guarda clientes, registros e publicações. A branch do MVP fica no repositório de marca `Marcuslucindo/s44-assist`; o código está em `business-suite/`.

`clients` contém os perfis do CRM. Os outros módulos referenciam `clients.id` por chave estrangeira; atualizar o cliente altera os nomes exibidos nas oportunidades, nos projetos, no financeiro e nas propostas. Os registros guardam dados específicos de cada módulo; operações de exclusão preservam vínculos. A ficha do cliente permite listar e criar registros vinculados. O escopo atual é uma equipe em um único workspace.

O Dashboard calcula receitas liquidadas no mês, pipeline, conversão e progresso da meta. A meta inicial é de R$ 30 mil; na demonstração ela pode ser alterada no navegador. O CRM inclui um contato principal por empresa e um histórico de interações. O escopo do Financeiro é o saldo acumulado por regime de caixa e os lançamentos pendentes. Projetos registra tarefas e entregas como descrição. Produtos digitais aceita lançamentos manuais de Kiwify e Hotmart. Agenda registra data, hora e situação. S44 AI tem uma área reservada para receber um provedor em etapa posterior.

Propostas usam jsPDF no navegador e incluem cliente, validade, investimento e escopo. LiveDeck tem navegação, teclado, transições, gráfico de etapas e estimativa de horas poupadas. O nome público é sugerido pelo cadastro e fica editável. A renderização pública recebe apenas título, nome público e texto público. Os dados internos do CRM e financeiro não são consultados na rota pública. A versão publicada em D1 é uma cópia explícita desses três campos, atualizada ao compartilhar novamente e revogável. O HTML exportado é independente e pode continuar circulando após revogação.

O repositório `studio44designbr/studio44-central` tem fluxos comerciais sobrepostos e usa Supabase. Esses serviços e seus dados não são utilizados pela Business Suite. A demonstração trabalha apenas com dados fictícios. Não foi executada migração da Central.

## Publicação gratuita da demonstração

[Demonstração do MVP](https://s44-assist-business-suite-demo.studio44design-br.workers.dev/) · [LiveDeck fictício servido pelo D1](https://s44-assist-business-suite-demo.studio44design-br.workers.dev/live/6d7bf8df-839e-4824-a8fe-eb6eb0460b8a)

Use a conta Cloudflare Studio44 com o plano Workers Free. Reutilize o D1 `s44-assist-suite-demo` existente ou rode `npx wrangler d1 create s44-assist-suite-demo`. Se a conta mudar, ajuste o ID do D1 em uma cópia local do arquivo de configuração. Aplique `npx wrangler d1 migrations apply DB --remote`, rode `npm run build` e publique com `npm run deploy`. O Wrangler exige autenticação Cloudflare da conta responsável. O domínio `workers.dev` atende à demonstração sem compra de domínio.

O modo `demo` bloqueia escrita na API. Os registros editados ficam em localStorage e os links LiveDeck de demonstração incorporam os três campos públicos no fragmento da URL. Esse formato é destinado exclusivamente a dados fictícios e pode ser aberto em outro navegador com a mesma URL. Os dados do navegador podem ser apagados limpando os dados do site.

## Ativação do ambiente privado

1. Copie `wrangler.jsonc` para `wrangler.live.jsonc` e configure outro nome de Worker, outro D1 e `APP_MODE=private`. Aponte para um hostname dedicado e desabilite `workers_dev` no ambiente privado.
2. No Cloudflare Zero Trust, crie uma aplicação Access para o hostname com política de acesso individual à equipe. Configure uma aplicação de caminho mais específico com política pública para `/live/*` se quiser permitir acesso de clientes externos. O Worker valida assinatura RS256, emissor, audiência, validade e sujeito do JWT enviado pelo Access antes de atender a API privada. Configure `ACCESS_TEAM_DOMAIN` e `ACCESS_AUD` em `vars` no ambiente privado. Os identificadores esperados são o domínio da equipe e a audiência da aplicação do Access.
3. Aplique as migrações com `npx wrangler d1 migrations apply DB --config wrangler.live.jsonc --remote`. Compile e publique usando `npm run deploy -- --config wrangler.live.jsonc`.
4. Verifique login de um membro, bloqueio de visitante, criação e persistência de um registro de teste, publicação de um LiveDeck sem dados internos e revogação. O ambiente privado deve usar uma base vazia antes de inserir dados reais.

Referências oficiais
- [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)
- [Preços e limites do D1](https://developers.cloudflare.com/d1/platform/pricing/)
- [Configuração Wrangler](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Validação de JWT do Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)

## Kiwify

A Central privada recebe eventos de compra aprovada, reembolso e chargeback do e-book Negócio Inteligente. No Worker privado, configure como segredos KIWIFY_CLIENT_ID, KIWIFY_CLIENT_SECRET, KIWIFY_ACCOUNT_ID e KIWIFY_WEBHOOK_TOKEN. Configure KIWIFY_PRODUCT_ID com o UUID do produto na Kiwify. Use o mesmo token longo e aleatório no formulário do webhook e no Worker.

No Cloudflare Access, permita requisições externas somente no caminho /integrations/kiwify para o webhook. A rota valida a assinatura e consulta a venda na API antes de gravar no D1. O botão Verificar conexão Kiwify, em Produtos digitais, testa a autenticação e a permissão de leitura de Produtos.

A compra aprovada em BRL alimenta Contas a receber pelo valor líquido informado pela Kiwify. A Central registra uma vez por pedido. Um estorno comunicado antes da liquidação retira o recebível. Quando o recebível já foi liquidado, a conciliação do estorno é manual. A sincronização cobre novas notificações do e-book. A importação de histórico e a conciliação automática dos repasses ainda não estão disponíveis.
