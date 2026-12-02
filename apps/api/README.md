# @controlperson/api

API Express com Prisma e MySQL/MariaDB.

- `src/app.js`: composicao do servidor HTTP e registro de modulos.
- `src/server.js`: inicializacao, arquivos estaticos e encerramento.
- `src/config/`: configuracao e validacao do ambiente.
- `src/database/`: conexao Prisma e adapter MySQL.
- `src/modules/`: rotas e schemas por dominio.
- `src/middleware/`: autenticacao e tratamento de erros.
- `src/shared/`: validadores, serializacao e filtros de propriedade compartilhados.
- `prisma/`: schema e migrations.
- `tests/integration/`: testes HTTP com banco simulado.

Execute os comandos da [raiz do repositorio](../../README.md). Consulte o [contrato HTTP](../../docs/api.md) e o [guia de migrations](../../docs/database.md).
