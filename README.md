# Clínica Vet (protótipo)

Jogo de merge com tema de clínica veterinária, feito para rodar no iPhone como web app (PWA), sem App Store.

## Rodar no PC

```bash
npm install
npm run dev      # abre em http://localhost:5173 e mostra o endereço da rede para testar no iPhone
npm test         # testes da lógica do jogo
npm run build    # gera a versão final em dist/
```

Para testar no iPhone antes de publicar: PC e iPhone na mesma rede Wi-Fi, abra no Safari o endereço "Network" que o `npm run dev` mostra.

## Publicar

Cada `git push` na branch `main` roda o workflow `.github/workflows/deploy.yml`, que testa, gera o build e publica no GitHub Pages.
No GitHub: Settings → Pages → Source = **GitHub Actions** (só na primeira vez).

## Instalar no iPhone

1. Abra o link do GitHub Pages no **Safari**.
2. Toque em **Compartilhar** → **Adicionar à Tela de Início**.
3. Abra pelo ícone. O jogo funciona offline depois da primeira abertura.

## Protótipo visual

Tela estática com a direção de arte (cartoon semi-3D, arte original): `public/visual/index.html`, publicada em `/visual/`.

## Estrutura

- `src/data/` números e conteúdo do jogo (cadeias, geradores, pacientes, progressão, balanceamento)
- `src/core/` regras do jogo sem desenho (`Game.ts`) e salvamento (`save.ts`)
- `src/scenes/` telas em Phaser
- `tests/` testes da lógica
- `docs/` arquitetura, cadeias de merge
- `arte/` guia de estilo e imagens de teste
