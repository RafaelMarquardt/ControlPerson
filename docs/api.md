# Contrato HTTP

As rotas de importacao e classificacao de cupons fiscais estao no [guia de NFC-e](receipts.md).

As rotas de importacao de faturas e encontro com lancamentos estao no [guia de conciliacao](statements.md).

As rotas tambem aceitam o prefixo `/api` e a barra final nas listas.

| Metodo | Rota | Uso |
| --- | --- | --- |
| GET | `/health` | Verificacao do processo HTTP |
| POST | `/auth/signup` | Cadastro: `nome`, `email`, `senha` |
| POST | `/auth/login` | Login: `email`, `senha`; retorna JWT |
| GET, POST | `/carteiras` | Listar/criar carteiras do usuario |
| GET, DELETE | `/carteiras/:id` | Consultar/excluir carteira propria |
| GET, POST | `/portadores` | Listar/criar portadores |
| GET | `/portadores/:id` | Consultar portador proprio |
| GET, POST | `/lancamentos` | Listar os ultimos 100/criar lancamentos |
| GET | `/lancamentos/:id` | Consultar lancamento proprio |

Nas rotas protegidas envie `Authorization: Bearer <access_token>`. O administrador da carteira vem do token; `id_usuario_admin` enviado pelo cliente e ignorado. Carteiras com portadores nao podem ser excluidas (HTTP 409).

Valores sao validados e persistidos como decimais; prefira strings como `"123.45"` na entrada. Respostas mantem numeros para compatibilidade. Lancamentos exigem valor positivo e `tipo` (`entrada` ou `saida`). Datas usam `AAAA-MM-DD`; um lancamento pago exige `data_pagamento`.

Exemplo de criacao de lancamento:

```json
{
  "id_portador": 1,
  "id_analitica": 1,
  "valor": "125.50",
  "tipo": "saida",
  "descricao": "Mercado",
  "data_lancamento": "2026-11-07",
  "pago": true,
  "data_pagamento": "2026-11-07"
}
```

O portador deve pertencer a carteira do usuario autenticado. A analitica precisa existir: cadastre o catalogo pelo Prisma Studio (`npm run db:studio`). Nao foram criadas categorias ou contas automaticamente.

