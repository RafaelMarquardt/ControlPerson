# Desenvolvimento

Requisitos: Node.js 22.12+ (recomendado Node 24 LTS), npm e um servidor MySQL/MariaDB com banco e usuario criados.

1. Na raiz, execute `npm ci`.
2. Copie `apps/api/.env.example` para `apps/api/.env`.
3. Configure `DATABASE_URL` e `SECRET_KEY`. Gere o segredo com `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
4. Para **banco vazio**, execute `npm run db:deploy` e depois `npm run db:generate`.
5. Em terminais separados, execute `npm run dev:api` e `npm run dev:web`.

Para preparar um login inicial, configure `INITIAL_USER_NAME`, `INITIAL_USER_EMAIL` e `INITIAL_USER_PASSWORD` em `apps/api/.env`. Com MySQL e migrations configurados, execute `npm run db:seed` na raiz. O comando salva a senha com hash bcrypt e preserva contas existentes com o mesmo e-mail. As variaveis de usuario inicial pertencem somente ao backend e nao devem ser copiadas para o ambiente do Vite.

Frontend: http://localhost:5173. API: http://localhost:8000. Health check: `/health` ou `/api/health`.

O seletor claro/escuro fica no cabecalho. O tema inicial acompanha o sistema; a escolha manual e salva no navegador em `pc_theme` e sincronizada entre abas. A paleta fica em `apps/web/src/styles/theme.css`, e `apps/web/public/theme.js` aplica o tema antes da renderizacao para evitar uma tela clara no carregamento.

O Vite encaminha `/api` para o backend durante o desenvolvimento. Em producao, o Express atende o frontend compilado e a API no mesmo dominio. Para usar outro dominio de API, configure `VITE_API_URL` no frontend antes do build e `CORS_ORIGINS` no backend.

Caracteres especiais no usuario/senha da URL do banco precisam de percent-encoding. O adapter usa conexao TCP ao MySQL da hospedagem. Conexoes externas que exijam TLS precisam de configuracao explicita do adapter; parametros da query da URL nao sao repassados ao driver.

## Verificacao e escopo atual

```sh
npm test
npm run lint
npm run db:validate
npm run build
```

Os testes HTTP usam banco simulado para verificar autenticacao, permissoes, contratos e validacoes. Nao substituem testes de integracao com MySQL real.

Na verificacao dos modulos financeiros, os 40 testes, o lint, a validacao Prisma e o build passaram. As migrations foram geradas sem acessar um banco; sua aplicacao e o isolamento das transacoes em MySQL real ainda precisam de uma conexao configurada. `npm audit --omit=dev` nao encontrou vulnerabilidades; a auditoria completa apontou 7 alertas moderados na cadeia de desenvolvimento do ESLint/TypeScript (minimatch), que nao foi alterada com atualizacoes forcadas.

O frontend tem layout responsivo com menu lateral, dashboard com grafico e despesas por categoria, carteiras, busca e filtros de lancamentos e controle de pagamento de faturas. As telas financeiras usam dados demonstrativos em estado compartilhado durante a navegacao; recarregar a pagina restaura os exemplos. O modulo de [cupons fiscais](receipts.md) possui entrada por foto/PDF/XML, login, revisao de categorias e persistencia na API. A consulta online do Parana ainda precisa ser validada com um cupom real. Os cupons nao sao misturados com os dados demonstrativos do dashboard.

A pagina de [conciliacao](statements.md) importa PDFs textuais de fatura e trabalha com os lancamentos reais da API. Os bancos selecionaveis sao Nubank, Mercado Pago, Banco do Brasil e Inter; o leitor heuristico compartilhado ainda precisa ser validado com PDFs reais desses bancos. Ha revisao das linhas antes de importar e confirmacao individual de vinculos, criacao e descarte de movimentos.
