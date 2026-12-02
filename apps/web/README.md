# @controlperson/web

Frontend React + TypeScript + Vite.

- `src/app/`: rotas, layout, navegacao, dados de demonstracao e estado compartilhado.
- `src/features/`: paginas, tipos e acesso a API agrupados por funcionalidade.
- `src/shared/`: componentes de interface, cliente HTTP e formatadores reutilizaveis.
- `src/styles/`: estilos globais e responsividade.
- `public/`: arquivos estaticos servidos sem transformacao.
- `src/main.tsx`: ponto de entrada do React.

A interface e uma previa com dados locais; atualizar a pagina restaura os exemplos. O Vite encaminha `/api` para a API na porta 8000.

Execute os comandos da [raiz do repositorio](../../README.md). Veja a [arquitetura](../../docs/architecture.md) e o [guia de desenvolvimento](../../docs/development.md).
