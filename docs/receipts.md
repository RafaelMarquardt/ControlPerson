# Cupons fiscais (NFC-e)

## Fluxo disponivel

Na pagina **Cupons fiscais**, o usuario entra ou cria sua conta, seleciona uma foto/PDF ou cola o link do QR Code de uma NFC-e do Parana. O navegador localiza o QR Code; a API consulta o endereco oficial e extrai os produtos. Os itens recebem sugestoes de categoria, que podem ser corrigidas antes de salvar.

Tambem e possivel selecionar o XML processado da NFC-e (`nfeProc`, modelo 65). A imagem/PDF e processada no navegador e nao e enviada ao backend. Para arquivos sem QR Code legivel, o usuario deve recortar/refotografar o codigo, colar o link ou importar o XML. Nao ha OCR do texto do cupom nesta versao.

Limites: foto/PDF de ate 12 MB, JPG/PNG/WebP, primeiras 5 paginas do PDF, ate 990 itens por cupom e XML de ate 500 KB. A leitura de PDF e carregada sob demanda. Links do QR Code sao aceitos somente para hosts e caminhos oficiais permitidos do Parana; cada redirecionamento e validado, com timeout e limite de resposta.

## Classificacao

Categorias: Mercado, Alimentacao fora de casa, Carro, Casa e limpeza, Saude e Outros/revisar. As sugestoes usam regras sobre descricao, NCM quando disponivel e contexto do estabelecimento. O sistema registra a origem e o nivel de confianca da sugestao. Nao ha envio para modelos de IA ou servicos pagos.

Exemplos: arroz -> Mercado; refeicao em restaurante -> Alimentacao; gasolina -> Carro; detergente de supermercado -> Casa e limpeza. Produtos desconhecidos ficam em Outros/revisar. A alteracao feita na revisao fica registrada como manual; ela ainda nao treina regras para compras futuras.

Os valores de cada item sao tratados em centavos. No XML, descontos, frete, seguro e outras despesas do item sao considerados. Diferencas para o total da nota, inclusive descontos globais, ficam em `ajuste`, separadas dos totais por categoria. Itens com `indTot=0` sao preservados sem compor os gastos.

## Persistencia e API

A migration `20261107010000_cupons` adiciona `cupom_fiscal` e `item_cupom`, sem alterar tabelas financeiras existentes. Cupom e itens sao salvos juntos por nested write do Prisma. A unicidade de `(id_usuario, chave)` impede duplicidade na mesma conta. Cada usuario acessa apenas seus cupons.

Depois de configurar o banco e revisar a baseline, aplique as migrations com `npm run db:deploy` e gere o cliente com `npm run db:generate`. Nenhuma migration foi aplicada automaticamente em um banco real.

| Metodo | Rota | Uso |
| --- | --- | --- |
| GET | `/cupons/categorias` | Categorias suportadas |
| POST | `/cupons/prever` | Recebe `{ url }` ou `{ xml }`, retorna `{ cupom, token }` |
| POST | `/cupons` | Recebe `{ token, categorias: [{ numero, categoria }] }` para salvar a revisao |
| GET | `/cupons` | Ultimos 50 cupons do usuario, com itens |

Todas as rotas exigem JWT e aceitam o prefixo `/api`. A previa assinada expira em 15 minutos e so pode ser salva pela mesma conta. Todos os itens devem receber uma categoria na revisao. O modulo limita requisicoes a 20 por minuto por IP.

O resumo da pagina considera os ultimos 50 cupons e informa ajustes separadamente. O modulo nao cria lancamentos financeiros automaticamente: isso evita somar a mesma compra no cupom e em um lancamento ja registrado. As demais telas continuam demonstrativas e nao usam os gastos dos cupons.

## Consulta do Parana e verificacao

A integracao usa o portal publico indicado pela [SEFA-PR](https://sped.fazenda.pr.gov.br/NFCe/Pagina/Web-Services-NFC-e). As informacoes sobre a consulta estao no [guia de QR Code do Parana](https://sped.fazenda.pr.gov.br/NFCe/Pagina/QR-Code).

O parser confere chave, emitente, itens, total e a indicacao de autorizacao na pagina. Documentos cancelados, homologacao, CAPTCHA, indisponibilidade ou formato nao reconhecido produzem erro e nao sao salvos. Um XML importado declara o estado no momento em que foi gerado; esta versao nao verifica assinatura digital nem consulta cancelamentos posteriores do XML.

**A consulta online ainda precisa ser validada com uma NFC-e real do Parana.** Os testes usam XML e HTML sinteticos, com CNPJ/chave ficticios; eles nao comprovam compatibilidade com todas as variacoes do portal. A consulta ao endereco oficial sem cupom real retornou erro do portal. Mudancas de layout ou desafios humanos podem exigir ajuste no adapter; nao ha mecanismo de contorno de CAPTCHA.

## Organizacao do codigo

- `apps/api/src/modules/cupons/`: parser XML, consulta do Parana e rotas; classificacao e valores monetarios ficam em `apps/api/src/shared/` para reuso pela conciliacao.
- `apps/web/src/features/receipts/`: leitura local de QR/PDF, interface de revisao e tipos.
- `apps/api/tests/fixtures/`: exemplos sinteticos, sem documentos de consumidores reais.
- `apps/api/tests/integration/cupons.test.js`: testes de classificacao, consultas controladas, autorizacao e importacao.
