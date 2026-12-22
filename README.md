# Clínica Vet (protótipo)

Coleção de minigames com tema de clínica veterinária, feita para rodar no iPhone como web app (PWA), sem App Store. O menu principal tem um ícone para cada minigame:

- **Prêmios** (o presente no canto): presente diário, roleta, cofrinho, passe, álbum e mais. A lista completa está em [docs/FUNCIONALIDADES-NOVAS.md](docs/FUNCIONALIDADES-NOVAS.md).
- **Clínica**: jogo de merge (gerar itens, juntar iguais e atender os pacientes).
- **Combina Pet**: combinar 3 petiscos iguais, com 10 fases (cada fase é uma sessão de fisioterapia de um paciente).
- **Minigames da cidade**: um ícone para cada um no mapa e todos juntos em Diversão → Minigames. A lista está em [docs/MINIGAMES.md](docs/MINIGAMES.md).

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

## Protótipo visual 2.5D

`prototipo/index.html`, publicado em `/prototipo/`. Tem três abas:

- **Tabuleiro**: gerar itens, arrastar, juntar, atender pacientes, com animações e efeitos.
- **Clínica**: cena 3D isométrica com uma tarefa de reforma.
- **Modelos**: todas as entidades 3D separadas, com visualização girando.

Os modelos ficam em `src/prototipo/modelos/`. Para exportar os PNGs de cada entidade para `arte/entidades/`: `npm run dev` e, em outro terminal, `npm run arte:exportar` (usa o Microsoft Edge instalado no PC).

O primeiro protótipo estático continua em `public/visual/` (`/visual/`).

## Estrutura

- `src/data/` números e conteúdo do jogo (cadeias, geradores, pacientes, progressão, balanceamento)
- `src/core/` regras sem desenho: clínica (`Game.ts`), Combina Pet (`combina.ts`) e salvamento (`save.ts`)
- `src/scenes/` telas em Phaser
- `tests/` testes da lógica
- `docs/` arquitetura, cadeias de merge
- `arte/` guia de estilo e imagens de teste
