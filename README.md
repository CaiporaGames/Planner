# Planner · Mercado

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
- Firebase opcional: cópia integral manual com revisão para evitar sobrescrita concorrente. Sincronização automática multi-dispositivo e importação de backup ainda não implementadas. Não usar dados sensíveis neste repositório público.

## Firebase
1. Cria um projeto no Firebase Console, regista uma aplicação web e cria Cloud Firestore.
2. Copia .env.example para .env.local e preenche os quatro campos com a configuração web. Nunca guardes credenciais privadas no GitHub.
3. Ativa Google em Authentication > Sign-in method. Abre o app, em Configurações autoriza uma conta e copia o UID apresentado; o login não é necessário no modo local.
4. Substitui REPLACE_WITH_OWNER_UID em firestore.rules pelo UID da tua conta (regra fecha o acesso a terceiros). Não uses regras públicas.
5. Instala/usa Firebase CLI: `npx firebase-tools login`, `npx firebase-tools use --add`.
6. Executa `npm run build` e `npx firebase-tools deploy --only hosting,firestore:rules`. Autoriza o domínio publicado no Firebase Authentication se necessário.
7. No app, usa 'Consultar versão remota' antes do primeiro envio. Em novo dispositivo, descarrega primeiro a cópia remota. Faz backup antes de substituir dados locais.

## Regras
- Semana segunda–domingo; calendário local. Trimestres e semestres civis. Valores monetários em cêntimos; orçamento e gastos reais por data da compra.
- Preço de compra em euros por unidade de medida; quando falta o preço real, o item é assinalado mas não entra nas despesas reais. Estimativas não são despesas.
- Produto arquivado não gera novas compras; ocorrências já guardadas preservam o seu histórico. Alteração de regra afeta ocorrências ainda não materializadas.
- Comparações são baseadas nas compras registadas, não em preços em tempo real. Comparar apenas o mesmo produto/unidade.
- Versão 0.1: validação básica de backup, sem gestão de lotes, OCR, código de barras, alertas push ou otimização de carrinho.

## Próximos passos
Testes de interface, sincronização granular e automática, importação/validação de backup, reservas de despesas futuras, preços por embalagem, gestão de despensa, notificações e comparação de carrinhos completos.

## Atualização: preços, etiquetas e previsão
O preço de referência pode usar kg/g, L/mL, unidades, dúzias ou embalagens, conforme a medida do produto. Para unidades/embalagens com preço por peso ou volume, indica a medida média e, na compra, a quantidade real medida. Os dados anteriores mantêm o significado original. Tags podem ser criadas diretamente no formulário, filtram produtos e compras e não alteram a recorrência quando expiram. Prioridades ordenam os produtos e o orçamento sugere rever produtos opcionais ou de prioridade baixa, sem os remover. A previsão reserva compras conhecidas para as semanas seguintes do mês; preços em falta e semanas que atravessam meses são assinalados. Não equivale a uma garantia de saldo.
