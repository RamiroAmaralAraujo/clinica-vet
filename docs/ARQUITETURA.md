# Arquitetura e progressão

## Princípios

1. **Regras separadas do desenho.** `src/core/Game.ts` tem toda a lógica (tabuleiro, energia, pedidos, XP). As cenas do Phaser só chamam os métodos e redesenham. Assim a lógica é testada sem navegador e a arte pode mudar sem mexer nas regras.
2. **Conteúdo em dados.** Cadeias, geradores, pacientes, níveis e balanceamento ficam em `src/data/`. Adicionar uma cadeia, gerador ou nível é editar uma tabela.
3. **Save versionado.** `SaveData.version` + `migrate()` em `save.ts`. Toda mudança no formato do save ganha um passo de migração, para o progresso do jogador nunca se perder.

## Minigames

O jogo é um conjunto de minigames ligados pela história. Por enquanto todos ficam livres no menu principal; quando a lore existir, cada um passa a ser aberto em momentos certos da história.

| Tela | Arquivo | Regras | Conteúdo |
| --- | --- | --- | --- |
| Menu principal (ícone de cada minigame, moedas, ajustes) | `src/scenes/MenuScene.ts` | – | – |
| Clínica (merge) | `src/scenes/BoardScene.ts` | `src/core/Game.ts` | `src/data/chains.ts`, `generators.ts`, `patients.ts`... |
| Combina Pet (combinar 3) | `src/scenes/CombinaScene.ts` | `src/core/combina.ts` | `src/data/combina.ts` |

- Um único `Game` (estado e save) é criado em `main.ts` e fica no `registry` do Phaser; todas as telas leem dele. As moedas são uma carteira só para todos os minigames.
- Cada minigame guarda o próprio progresso dentro do save (`SaveData.combina` para o Combina Pet).
- Para entrar num minigame a partir da história no futuro: `this.scene.start('combina', { fase: 3 })`.

### Clínica: mecânicas além do merge

- **Bolha:** em 10% dos merges, uma cópia do item novo aparece numa bolha ao lado. Dá para comprar com moedas em 60 s; depois ela estoura. Itens na bolha não mexem, não juntam e não entregam.
- **Presentes e baús** (`src/data/baus.ts`): casas do tipo `chest` que soltam um item por toque. O presente abre na hora; o baú destranca em 2 minutos (ou na hora, pagando moedas). Chegam a cada 4 pedidos, com pacientes VIP e a cada subida de nível. Sem casa livre, esperam em `SaveData.pendingCells`.
- **Pacientes VIP:** no máximo um por vez, a partir do nível 2. Têm tempo (8 min), pagam o dobro de moedas, dão presente e 2 patinhas extras. Se o tempo acaba, vão embora.
- **Patinhas e reforma** (`src/data/reforma.ts`): cada pedido dá 1 patinha por item. As 7 tarefas de reforma são feitas em ordem e cada uma muda a fachada (`cena-clinica-antes`, `cena-clinica-etapa-1..6`, `cena-clinica-depois`, renderizadas por `arte/blender/extras.py`).
- `Game.tick(now)` cuida de tudo que anda com o relógio (energia, bolhas, VIP); a cena chama a cada segundo.

### Combina Pet

- Grade 8x8 com 5 ou 6 tipos de petisco (ossinho, peixinho, patinha, cenoura, coração, folhinha).
- Trocar duas peças vizinhas que formem 3 ou mais iguais em linha. 4 em linha viram peça listrada (limpa a linha ou coluna), L ou T viram peça brilhante (estoura 3x3), 5 em linha viram o novelo arco-íris (leva todas de uma cor).
- Especiais trocadas entre si fazem combos: listrada + listrada = cruz, listrada + brilhante = 3 linhas e 3 colunas, brilhante + brilhante = 5x5, novelo + peça = todas daquela cor, novelo + novelo = tabuleiro inteiro.
- Peças que caem e combinam sozinhas (cascata) multiplicam os pontos.
- Cada fase é uma sessão de fisioterapia de um paciente, com objetivo (pontos ou coletar petiscos), limite de jogadas e 3 estrelas. Jogadas que sobram viram 250 pontos cada. Vencer dá moedas (10 + 10 por estrela) e libera a próxima fase.
- As 10 fases ficam em `src/data/combina.ts` (`FASES`). Adicionar uma fase é acrescentar uma linha.

## Progressão (pronta para a lore)

```
Pedido atendido ──► moedas + XP ──► sobe de nível ──► libera conteúdo
                                         │
                                         ├─ novas cadeias e geradores (unlockChains / unlockLevel)
                                         ├─ pedidos mais difíceis (maxOrderLevel, maxItemsPerOrder)
                                         ├─ recompensa (moedas, energia)
                                         └─ capítulo da história (chapter) ──► lore futura
```

- `src/data/progression.ts` define cada nível: XP necessário, o que libera e o `chapter` (capítulo da história) que começa nele.
- O evento `levelUp` traz o capítulo. Hoje a tela só mostra "Novo capítulo da história (em breve)". Quando a lore existir, entra uma cena de diálogo (`StoryScene`) que lê os textos de `src/data/story/<capitulo>.ts`.
- `SaveData.seenChapters` guarda os capítulos já vistos, para não repetir.

## Próximas peças (ordem sugerida)

| Peça | Onde entra | Depende de |
| --- | --- | --- |
| Arte dos itens no tabuleiro | campo `sprite` em `chains.ts` + atlas | Guia de estilo aprovado |
| Tela da clínica (reformas) | `ClinicScene`, `src/data/clinic.ts`, moeda "patinhas" | Protótipo validado |
| Mais minigames (Banho e tosa, Vacina...) | uma cena por minigame + um cartão no `MenuScene` | – |
| Ligar minigames à história | a história chama `scene.start('<minigame>', {...})` | Lore escrita |
| História | `StoryScene`, `src/data/story/` | Lore escrita |
| Novas clínicas | lista de clínicas com cadeias próprias | Conteúdo da primeira clínica |
