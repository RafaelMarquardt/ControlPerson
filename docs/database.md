# Banco de dados

Schema: [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma). Migrations: [`apps/api/prisma/migrations`](../apps/api/prisma/migrations).

Relacoes: usuario -> carteira -> portador -> lancamento; cada lancamento tambem referencia analitica.

O modulo de NFC-e adiciona usuario -> cupom_fiscal -> item_cupom. Consulte o [guia de cupons](receipts.md) para os detalhes e a migration aditiva.

O modulo de cartoes adiciona usuario/portador -> importacao_cartao -> item_extrato_cartao -> lancamento. Cada lancamento pode ter no maximo um vinculo de conciliacao. Consulte o [guia de faturas](statements.md).

## Prisma e migrations

```sh
# Validar schema
npm run db:validate

# Criar/aplicar nova migration SOMENTE no banco de desenvolvimento
npm run db:migrate -- --name nome_da_alteracao

# Aplicar migrations versionadas em banco vazio ou ja gerenciado
npm run db:deploy

# Gerar Prisma Client
npm run db:generate

# Inspecionar e cadastrar dados localmente
npm run db:studio
```

`migrate dev` precisa de um banco de desenvolvimento e permissoes para criar um shadow database. Na hospedagem, use `migrate deploy`; nao execute `migrate dev` ou `migrate reset` em producao.

### Se o banco antigo ainda existe

**Nao aplique a migration inicial diretamente no banco antigo.** Ela cria as tabelas e pressupoe um banco vazio. Faca backup e compare primeiro o schema real com `apps/api/prisma/schema.prisma` usando uma copia do banco. `prisma db pull` pode ajudar, mas sobrescreve o schema local; use uma copia do arquivo e revise as diferencas.

A tabela `analitica` era referenciada pelo Python, mas nao tinha modelo nem SQL no repositorio. O novo schema define apenas `id_analitica` e `nome`, como catalogo compartilhado. Essa estrutura e uma suposicao documentada. Confira a definicao real antes de adotar migrations em um banco existente.

Somente se o banco ja tiver estrutura equivalente a migration inicial, registre a baseline, a partir de `apps/api/`:

```sh
npx prisma migrate resolve --applied 20261107000000_init
```

Isso registra a migration como aplicada, sem executar o SQL. Se houver diferencas, prepare uma baseline correspondente ao banco real e uma migration separada para reconciliar o schema antes do deploy. Nao ha migracao automatica de dados do banco antigo.

