# Arquitetura e progressão

## Princípios

1. **Regras separadas do desenho.** `src/core/Game.ts` tem toda a lógica (tabuleiro, energia, pedidos, XP). As cenas do Phaser só chamam os métodos e redesenham. Assim a lógica é testada sem navegador e a arte pode mudar sem mexer nas regras.
2. **Conteúdo em dados.** Cadeias, geradores, pacientes, níveis e balanceamento ficam em `src/data/`. Adicionar uma cadeia, gerador ou nível é editar uma tabela.
3. **Save versionado.** `SaveData.version` + `migrate()` em `save.ts`. Toda mudança no formato do save ganha um passo de migração, para o progresso do jogador nunca se perder.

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
| Minigames (Banho e tosa, Vacina) | uma cena por minigame, disparada por um paciente especial | Tela da clínica |
| História | `StoryScene`, `src/data/story/` | Lore escrita |
| Novas clínicas | lista de clínicas com cadeias próprias | Conteúdo da primeira clínica |
