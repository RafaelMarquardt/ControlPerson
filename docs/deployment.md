# Publicacao na Hostinger

O suporte gerenciado a Node.js depende do plano: a Hostinger informa Business e Cloud; Single/Premium nao incluem Node.js. Confirme a disponibilidade de aplicativos Node.js no hPanel.

Configure o aplicativo com a **raiz do repositorio**, incluindo os dois workspaces:

- Node.js: 24 LTS (ou versao suportada >=22.12).
- Instalacao: `npm ci` (o build precisa das dependencias de desenvolvimento do frontend).
- Build: `npm run build`.
- Inicio: `npm start` (entrypoint efetivo: `apps/api/src/server.js`).
- Variaveis: `NODE_ENV=production`, `DATABASE_URL`, `SECRET_KEY`, `ACCESS_TOKEN_EXPIRE_MINUTES`, `CORS_ORIGINS` com o dominio real.
- Porta: usa `PORT` fornecida pela plataforma; escuta em `0.0.0.0`.
- Se houver proxy reverso confiavel, configure `TRUST_PROXY` conforme a topologia (por exemplo `1` para um unico proxy). Isso afeta os limites de tentativas por IP.

Crie o banco MySQL e o usuario no hPanel. Execute `npm run db:deploy` como etapa de release, com a conexao correta e backup quando houver dados, antes de iniciar a nova versao. O build gera o cliente Prisma e o frontend; nao altera o banco automaticamente. As variaveis devem estar disponiveis para o processo Node e para os comandos de migration. Em ambiente local, os scripts do workspace carregam `apps/api/.env`.

Referencias: [Node.js na Hostinger](https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/) e [Prisma com MySQL](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/mysql).

