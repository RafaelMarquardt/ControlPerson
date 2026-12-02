# Arquitetura e convencoes

O repositorio usa npm workspaces para instalar as dependencias e executar as duas aplicacoes a partir da raiz. Cada aplicacao mantem seu proprio `package.json` e configuracoes. Existe um unico `package-lock.json`, na raiz.

```text
apps/
  api/
    src/
      app.js
      server.js
      config/
        env.js
      database/
        prisma.js
      middleware/
        authenticate.js
        error-handler.js
      modules/
        auth/
        carteiras/
        portadores/
        lancamentos/
        cupons/
        extratos/
      shared/
        http-error.js
        classification.js
        money.js
        ownership.js
        serialize.js
        validation.js
    prisma/
      schema.prisma
      migrations/
    tests/
      integration/
    prisma.config.ts
    .env.example
    package.json
  web/
    src/
      main.tsx
      app/
        App.tsx
        layouts/
          AppLayout.tsx
          Sidebar.tsx
        state/
          useFinanceState.ts
        data/
          demo.ts
      features/
        dashboard/pages/
        wallets/
          pages/
          api/
          types.ts
        transactions/
          pages/
          types.ts
        invoices/
          pages/
          types.ts
        holders/api/
        receipts/
          pages/
          lib/
          types.ts
        statements/
          pages/
          lib/
          types.ts
      shared/
        api/client.ts
        lib/format.ts
        ui/Icon.tsx
      styles/
        globals.css
    public/
    .env.example
    package.json
docs/
```

## Backend

`server.js` carrega o ambiente, cria a conexao Prisma e inicia o processo. `app.js` configura o Express e registra os routers. Ele recebe o banco e a configuracao por parametro, permitindo executar os testes HTTP sem conectar ao MySQL.

Cada pasta em `modules/` agrupa um dominio. Os arquivos `*.routes.js` declaram os endpoints e suas operacoes; os `*.schemas.js` validam os dados de entrada. A selecao publica de usuario fica em `modules/auth/user.select.js`.

Os middlewares cuidam de autenticacao e respostas de erro. `shared/` contem apenas codigo utilizado por mais de um modulo: validadores basicos, serializacao, erros HTTP e filtros de propriedade. A conexao com o banco fica em `database/`; o schema e o historico SQL permanecem em `prisma/`.

Para adicionar um modulo:

1. Crie a pasta correspondente em `src/modules/`.
2. Declare schemas e um factory de router recebendo suas dependencias.
3. Registre o router em `src/app.js`, aplicando autenticacao e filtros de propriedade quando necessario.
4. Se houver alteracao de dados, atualize o schema Prisma e gere uma migration no banco de desenvolvimento.
5. Verifique o contrato HTTP e as permissoes nos testes existentes ou acrescente testes para o novo comportamento.

Quando as regras de um modulo crescerem, extraia-as para um arquivo `*.service.js` dentro do proprio modulo. As rotas atuais sao pequenas; nao foram criadas camadas vazias de controllers, services ou repositories.

## Frontend

`app/` compoe a aplicacao: rotas, estrutura visual, navegacao e estado entre as paginas. `app/data/demo.ts` concentra os exemplos; `app/state/useFinanceState.ts` centraliza as operacoes locais da previa.

`features/` agrupa o codigo por funcionalidade. Paginas ficam em `pages/`, tipos da interface em `types.ts` e chamadas HTTP em `api/` quando existirem. `holders/` contem o servico de portadores; ainda nao existe uma pagina para esse recurso.

`shared/` guarda recursos utilizados por varias funcionalidades: cliente Axios, formatadores e icones. Os tipos de cada funcionalidade continuam proximos dela. Os tipos retornados pela API ficam junto dos servicos e nao sao confundidos com os modelos locais da demonstracao.

Para adicionar uma funcionalidade:

1. Crie a pasta em `src/features/` e mantenha nela paginas, tipos e componentes especificos.
2. Reutilize `shared/` para recursos comuns; mova componentes para la quando forem realmente compartilhados.
3. Registre a rota em `app/App.tsx` e a navegacao em `app/layouts/Sidebar.tsx`.
4. Ao conectar a API, substitua o estado demonstrativo de forma explicita; nao misture os exemplos com dados reais.

## Configuracao, banco e publicacao

- Configure o ambiente local em `apps/api/.env`; os arquivos reais de ambiente nao sao versionados.
- Execute os scripts pela raiz. Os workspaces sao `@controlperson/api` e `@controlperson/web`.
- Mantenha migrations em `apps/api/prisma/migrations/`; mover as pastas nao alterou o SQL nem exige uma nova migration.
- O build web continua em `apps/web/dist/`. O servidor resolve esse diretorio a partir do proprio arquivo, sem depender da pasta em que o processo foi iniciado.
- Na hospedagem, mantenha a raiz do repositorio como raiz do projeto e os comandos `npm run build` e `npm start`. O entrypoint agora e `apps/api/src/server.js`.

Guias: [desenvolvimento](development.md), [API](api.md), [banco](database.md) e [publicacao](deployment.md).
