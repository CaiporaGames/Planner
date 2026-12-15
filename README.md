# Planner · Finanças Familiares

Aplicação pessoal de compras recorrentes e orçamento, em português, com React, TypeScript, Vite, Recharts e Firebase.

## Executar localmente
Requer Node.js 22+ e npm.
```bash
npm install
npm test
npm run dev
npm run build
```
Abre o endereço apresentado pelo Vite. Não precisas de Firebase nem de login para começar; os dados ficam no navegador. Não existem produtos fictícios inseridos automaticamente.

## Funcionalidades iniciais
- Dashboard, compras, biblioteca de produtos, calendário, orçamento, mercados, estatísticas, histórico e configurações.
- Frequências personalizadas, datas inicial/final, prioridades e tags com validade; tags classificam e não determinam recorrência.
- Preparação em casa e ajuste exclusivo de uma ocorrência ou da quantidade habitual.
- Checklist, preço real por unidade de medida e estabelecimento, histórico e gráficos por período civil.
- Armazenamento local e exportação JSON; PWA básica (cache após acesso online em produção).
- Firebase opcional: sincronização automática com controlo de revisão e deteção de conflitos por registo. Importação de backup ainda não implementada. Não usar dados sensíveis neste repositório público.

## Firebase
1. Cria um projeto no Firebase Console, regista uma aplicação web e cria Cloud Firestore.
2. Copia .env.example para .env.local e preenche os quatro campos com a configuração web. Nunca guardes credenciais privadas no GitHub.
3. Ativa Google em Authentication > Sign-in method. Abre o app, em Configurações autoriza uma conta e copia o UID apresentado; o login não é necessário no modo local.
4. Usa as regras firestore.rules da branch main, sem as tornar públicas. O grupo familiar não precisa de substituir REPLACE_WITH_OWNER_UID, que pertence apenas à rota legada.
5. Instala/usa Firebase CLI: `npx firebase-tools login`, `npx firebase-tools use --add`.
6. Executa `npm run build` e `npx firebase-tools deploy --only hosting,firestore:rules`. Autoriza o domínio publicado no Firebase Authentication se necessário.
7. No app, autoriza a tua conta Google, cria um grupo ou entra num grupo autorizado. Cada pessoa utiliza a sua conta. A cópia dos dados locais é opcional ao criar o grupo.

## Regras
- Semana segunda–domingo; calendário local. Trimestres e semestres civis. Valores monetários em cêntimos; orçamento e gastos reais por data da compra.
- Preço de compra em euros por unidade de medida; quando falta o preço real, o item é assinalado mas não entra nas despesas reais. Estimativas não são despesas.
- Produto arquivado não gera novas compras; ocorrências já guardadas preservam o seu histórico. Alteração de regra afeta ocorrências ainda não materializadas.
- Comparações são baseadas nas compras registadas, não em preços em tempo real. Comparar apenas o mesmo produto/unidade.
- Versão 0.1: validação básica de backup, sem gestão de lotes, OCR, código de barras, alertas push ou otimização de carrinho.

## Próximos passos
Testes de interface, migração da sincronização para documentos granulares, importação/validação de backup, reservas de despesas futuras, preços por embalagem, gestão de despensa, notificações e comparação de carrinhos completos.

## Atualização: preços, etiquetas e previsão
O preço de referência pode usar kg/g, L/mL, unidades, dúzias ou embalagens, conforme a medida do produto. Para unidades/embalagens com preço por peso ou volume, indica a medida média e, na compra, a quantidade real medida. Os dados anteriores mantêm o significado original. Tags podem ser criadas diretamente no formulário, filtram produtos e compras e não alteram a recorrência quando expiram. Prioridades ordenam os produtos e o orçamento sugere rever produtos opcionais ou de prioridade baixa, sem os remover. A previsão reserva compras conhecidas para as semanas seguintes do mês; preços em falta e semanas que atravessam meses são assinalados. Não equivale a uma garantia de saldo.

## Sincronização automática (histórico da v0.1; substituída pelo fluxo de grupos abaixo)
- Sem Firebase ou sem ativação, funciona em modo local sem login. A autorização Google protege o Firestore; mantém as regras de proprietário já existentes.
- Alterações ficam primeiro no armazenamento local (incluindo a última versão comum e revisão). A sincronização tenta enviar após 750 ms de alterações, de 15 em 15 segundos com o app visível, ao voltar à janela ou recuperar a ligação. Não sincroniza com o navegador fechado.
- As alterações em produtos, compras, tags e campos de orçamento diferentes são combinadas. Alterações simultâneas no mesmo registo pedem decisão; ambas as versões podem ser exportadas. Nenhum conflito é resolvido automaticamente por última escrita. A primeira ativação combina com base no estado inicial; produtos criados independentemente com IDs diferentes podem aparecer duplicados.
- O tema é local. Usa apenas uma aba ativa por navegador nesta versão. O Firestore ainda guarda um documento por conta; a aplicação bloqueia envios acima de 700 000 bytes JSON como proteção aproximada antes do limite do Firestore (1 MiB). Uma migração para documentos granulares será necessária antes de acumular um histórico muito grande. O armazenamento local pode igualmente atingir a quota do navegador.
- Não existe sincronização em segundo plano com a aplicação fechada; reconecta ao abrir. Não apagues os dados do navegador enquanto houver alterações por enviar. A exportação continua disponível em Configurações.

## Finanças domésticas (histórico da v0.2)
- Navegação agrupada: Visão geral, Finanças, Mercado e Administração. Perfis locais para atribuir objetivos, contas e compras; não são contas de autenticação. Objetivos e contribuições são visíveis a quem tem acesso ao estado partilhado.
- Despesas mensais/pontuais: valor previsto, categoria, responsável, vencimento, data inicial/final; registo único de pagamento por ocorrência, com valor real e data. O gráfico de gastos usa a data de pagamento; as contas por pagar usam o mês de vencimento. O Mercado integra automaticamente apenas compras com preço real, sem duplicação.
- Objetivos por pessoa ou partilhados, valor alvo, prazo, prioridade, contribuições e previsão de poupança mensal. Contribuições não são consideradas despesas. Arquivar preserva os registos guardados.
- As novas coleções opcionais são compatíveis com o estado v1 e participam na resolução de conflitos. Atualiza todos os dispositivos antes de sincronizar; clientes antigos não conhecem as coleções novas. A autorização Firebase permanece restrita à conta proprietária. Partilha com outras contas, papéis, convites e objetivos privados exigem migração para documentos com regras de acesso distintas; não partilhar a conta Google. Não foi implementada nesta etapa.

Uma despesa pode ser liquidada por valor diferente do previsto através da caixa 'Conta totalmente liquidada'. O gráfico usa o valor real.

## Grupos familiares (v0.3)
O fluxo de grupos substitui a sincronização pessoal antiga na interface. Faz backup local antes da mudança; a criação do grupo pode copiar os dados locais explicitamente, sem apagar a cópia local. Dados já enviados ao antigo documento owners/{uid}/planner/state não são migrados automaticamente. Não usar versões anteriores em paralelo.
1. Publica as novas firestore.rules e a aplicação. O novo grupo não necessita de substituir OWNER_UID (apenas a rota legada utiliza esse marcador).
2. Configura Google Authentication e entra em Configurações → Grupo familiar e acesso. Cria o grupo (um por conta proprietária), escolhendo se pretendes copiar os dados locais.
3. Cada convidado autoriza a sua própria conta e envia o UID. O administrador autoriza o UID com papel Membro familiar ou Colaborador de compras e envia o código do grupo. O código por si só não dá acesso. O administrador pode revogar ou alterar a função.
4. Cada grupo tem documentos separados de catálogo, compras, finanças e objetivos privados de cada UID. O colaborador lê catálogo e compras (incluindo histórico de mercado e orçamento de compras) e escreve apenas compras. Membros e administrador têm acesso às finanças comuns; objetivos privados são acessíveis apenas à conta que os criou. Objetivos anteriormente existentes são partilhados salvo se marcados privados antes da cópia. O proprietário do projeto Firebase mantém o acesso administrativo à base de dados através do Console.
5. A sincronização usa revisão por módulo e merge a três versões por registo. O cache é separado por conta e grupo. É possível continuar offline após entrar online; reabrir o navegador exige verificação online do acesso. Revogar não elimina cópias previamente descarregadas. Compras são atribuídas pelo cliente, não constituem auditoria autenticada por registo. Um documento por módulo continua sujeito ao limite Firestore; a migração granular e a validação de cada registo são trabalho futuro.
6. Rendimentos reais por pessoa, mês e categoria; saldo mensal = rendimentos recebidos menos gastos pagos; margem após contas previstas não inclui compras futuras nem saldo bancário inicial.

### Testar permissões sem dados reais
`npm install` e `npx --yes firebase-tools@14 emulators:exec --project demo-planner --only firestore "npm run test:rules"` (Java 21). O workflow Firestore access rules executa estes testes separadamente do build. O colaborador pode corrigir o histórico completo do módulo compras; as regras atuais não limitam cada edição a um único produto nem à semana corrente. Usa apenas uma aba ativa por navegador.

## Ajuda integrada
Cada aba tem dicas e um botão de ajuda no cabeçalho; o início tem um guia com atalhos para configurar o Planner. Em Configurações, as dicas podem ser desativadas localmente sem retirar o botão de ajuda. O guia de convites tem dois percursos (administrador e convidado), e o administrador pode copiar instruções com o código do grupo para enviar por mensagem. O envio é manual e o UID continua a exigir autorização no servidor.
