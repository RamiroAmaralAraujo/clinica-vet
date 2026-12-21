# Projeto: Clínica Vet (jogo de merge, PWA para iPhone)

- Stack: Phaser 4 + TypeScript + Vite; testes com Vitest; publicado no GitHub Pages pelo workflow em `.github/workflows/deploy.yml`.
- O dono do projeto não escreve código nem arte: Claude faz tudo. Textos do jogo e da documentação em português do Brasil.
- Regras do jogo ficam em `src/core/` (sem Phaser) e conteúdo em `src/data/`. Toda regra nova ganha teste em `tests/`.
- Mudou o formato do save? Suba `SAVE_VERSION` e adicione a migração em `src/core/save.ts`.
- A cada publicação, troque a versão do cache em `public/sw.js`.
- Arte segue `arte/GUIA-DE-ESTILO.md`. O jogo é original: não usar nome, arte, personagens ou textos de outros jogos.
- Rodar `npm test` e `npm run build` antes de publicar.
