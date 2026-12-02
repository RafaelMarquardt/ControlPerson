# Importacao e conciliacao de cartoes

## Escopo

A pagina **Conciliacao** recebe PDFs de fatura com texto selecionavel. Ha selecao de Nubank, Mercado Pago, Banco do Brasil e Inter. O leitor usa regras compartilhadas para linhas de compra com data, descricao e valor; **os layouts reais desses bancos ainda precisam ser validados com faturas de exemplo**. A selecao do banco identifica a origem; nao representa um adapter homologado para cada layout.

O PDF e lido no navegador com PDF.js. O texto extraido e enviado a API para analise e classificacao. O arquivo e o texto integral nao sao armazenados; persistem apenas os movimentos revisados e metadados da importacao. Limites: 15 MB, 40 paginas, 350 mil caracteres e 500 movimentos por importacao. PDFs digitalizados e protegidos por senha nao tem OCR/desbloqueio nesta versao.

## Fluxo

1. Entre na sua conta e escolha ou cadastre um cartao de credito. As carteiras e cartoes usados aqui sao reais, da API.
2. Escolha o banco e o mes da fatura. Informe o total que aparece no documento.
3. Selecione o PDF. Confira os itens extraidos, datas, valores, natureza e categorias. Desmarque linhas indevidas e adicione manualmente movimentos ausentes.
4. Revise a importacao. Diferencas para o total informado e possiveis repeticoes exigem confirmacao explicita.
5. Importe os movimentos, ainda sem criar lancamentos financeiros.
6. Na conciliacao, analise cada movimento e confirme um vinculo, crie um lancamento ou ignore o movimento.

Datas sem ano usam o mes de referencia: meses posteriores ao informado sao interpretados como pertencentes ao ano anterior. O usuario pode corrigir todas as datas antes da importacao. Parcelas sao mantidas na descricao; o sistema nao cria parcelas futuras nem reconhece automaticamente o valor total de uma compra parcelada.

O leitor pode omitir linhas sem data, interpretar cabeçalhos como movimentos ou encontrar linhas divididas entre colunas. A lista de linhas nao reconhecidas e auxiliar e nao garante que todos os movimentos ausentes tenham sido detectados. Confira o PDF e a diferenca para o total antes de confirmar. Faturas com saldo anterior, financiamento e ajustes podem ter diferencas legitimas; o usuario deve revisar esses casos.

## Classificacao e valores

As categorias sugeridas sao Mercado, Alimentacao fora de casa, Carro, Casa e limpeza, Saude e Outros/revisar. Regras sobre descricao e estabelecimento sugerem a categoria, que pode ser alterada antes de importar. Nao ha uso de IA externa.

Compras e encargos sao saidas; estornos e creditos sao entradas. Pagamentos de fatura sao identificados separadamente e nao entram na soma de novas despesas. O total de comparacao e compras + encargos - estornos, excluindo pagamentos. Valores sao validados com duas casas decimais e as comparacoes usam centavos.

## Regras de conciliacao

As sugestoes consultam lancamentos do mesmo usuario e cartao, com valor e direcao iguais e data de ate tres dias antes/depois. A descricao e usada para ordenar as sugestoes. Elas nunca sao confirmadas automaticamente.

- **Vincular:** registra a correspondencia com um lancamento existente. Nao cria outra despesa nem altera valor, categoria financeira ou pagamento do lancamento existente.
- **Criar e conciliar:** cria um lancamento no cartao, com a categoria financeira escolhida e `pago=false`, e registra o vinculo na mesma transacao. Se houver movimento semelhante, a criacao requer confirmacao explicita adicional.
- **Ignorar:** mantem o movimento no historico como ignorado, sem alterar lancamentos.
- **Pagamento de fatura:** so pode ser ignorado neste modulo; nao pode gerar outra despesa. A quitacao/transferencia entre conta bancaria e cartao e uma funcionalidade separada.

Um lancamento pode ser vinculado a apenas um item importado. Nao ha conciliacao de um item contra varios lancamentos, agrupamento de itens, desfazer/reabrir ou quitacao automatica. As categorias automaticas ficam no item importado. Para criar um lancamento financeiro, e necessario selecionar uma `analitica` existente no catalogo do sistema (que pode ser cadastrado pelo Prisma Studio).

As demais telas financeiras continuam demonstrativas. A conciliacao trabalha exclusivamente com os lancamentos reais da API, nao com os exemplos do dashboard ou com os itens de NFC-e.

## Duplicidade e concorrencia

O lote tem hash calculado sobre os movimentos financeiros normalizados, independente do nome do arquivo e da ordem das linhas. A chave unica por usuario/cartao/hash bloqueia a reimportacao do mesmo conjunto. Movimentos semelhantes de lotes anteriores ou repetidos no PDF sao sinalizados e exigem revisao; igualdade de descricao, valor e data nao comprova que duas compras sejam a mesma.

Importacao e conciliacao usam transacoes Prisma com isolamento Serializable. Cada movimento tem versao para rejeitar confirmacoes desatualizadas e o vinculo com lancamento e unico no banco. Conflitos transacionais retornam HTTP 409 para o usuario atualizar e tentar novamente; nao ha repeticao automatica de operacoes financeiras.

Os testes usam dubles do banco para verificar as regras e rollback; **as garantias de concorrencia e a migration ainda precisam ser testadas em MySQL real**.

## Banco e API

A migration `20261107020000_extratos_cartao` cria `importacao_cartao` e `item_extrato_cartao`, com vinculos para usuario, portador e lancamento. Nao altera valores nem gera lancamentos existentes. Configure o banco e siga o [guia de migrations](database.md) antes de executar `npm run db:deploy`.

Todas as rotas exigem JWT, aceitam `/api` e sao limitadas a 60 requisicoes por minuto por IP.

| Metodo | Rota | Uso |
| --- | --- | --- |
| POST | `/extratos/analisar` | Texto do PDF, banco e referencia -> itens sugeridos |
| POST | `/extratos/prever` | Cartao, metadados e itens revisados -> previa assinada por 15 minutos |
| POST | `/extratos` | Token e confirmacoes de diferenca/duplicidade -> lote salvo |
| GET | `/extratos` | Ultimas 50 importacoes da conta |
| GET | `/extratos/:id` | Itens e situacoes da importacao |
| GET | `/extratos/analiticas` | Catalogo de categorias para novos lancamentos |
| GET | `/extratos/itens/:id/sugestoes` | Correspondencias ordenadas para revisao |
| POST | `/extratos/itens/:id/conciliar` | Acao `vincular`, `criar` ou `ignorar`, com versao atual |

Codigo: `apps/api/src/modules/extratos/` e `apps/web/src/features/statements/`. Testes: `apps/api/tests/integration/extratos.test.js`.
