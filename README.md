# webwhat? — painel da empresa

Dashboard interna: carregas notas de pagamento, faturas, orçamentos e despesas (PDF ou foto) e o painel atualiza faturado, recebido, por receber, IVA, IRS retido, orçamentos, projetos e anuidades.

## Montar
1. Criar um projeto novo na Supabase.
2. SQL Editor → colar e correr `supabase/migrations/0001_dashboard.sql`.
3. Authentication → Users → **Add user** (o teu email + palavra-passe). Depois, em Sign In / Providers, desligar **Allow new users to sign up**.
4. Copiar `.env.example` para `.env.local` e preencher.
5. `npm install` · `npm run dev` · abrir http://localhost:3000
6. Na Vercel: importar o repositório e pôr as mesmas variáveis de ambiente.

## Como lê os documentos
- PDFs com texto (as tuas notas de pagamento, faturas do Portal das Finanças, orçamentos): por regras, sem custos — `src/lib/extrair/`.
- Fotografias e digitalizações: com IA, se `ANTHROPIC_API_KEY` estiver definida.
- Tudo passa por um ecrã de revisão antes de ser guardado. O mesmo ficheiro não entra duas vezes.

## Contas
Ver o comentário no topo de `src/lib/metricas.ts`. Valores sem IVA; "recebido" é o que entra na conta (já sem a retenção). O IVA a entregar é uma estimativa.
