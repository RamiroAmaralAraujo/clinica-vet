# A fazer: mecânicas e visual dos minigames

Lista das mecânicas de jogo identificadas no jogo de inspiração da clínica (merge de pedidos) e nos jogos de combinar 3, para trazer ao Clínica Vet com tema e arte próprios. O desenvolvimento acontece na branch `refatoracao-minigames`; a `main` só recebe quando estiver pronto.

Legenda: [x] já existe · [ ] a fazer · ⭐ entre as 10 propostas para começar

## Clínica (merge de pedidos)

### Já existe
- [x] Geradores com energia (armário de curativos, farmácia, pet shop)
- [x] Juntar dois itens iguais para subir de nível (3 cadeias de 8 níveis)
- [x] Pedidos de pacientes com recompensa em moedas e experiência
- [x] Casas bloqueadas (caixas) e itens embalados
- [x] Subida de nível com caixa de recompensa
- [x] Reforma da fachada da clínica

### A fazer
- [x] ⭐ 1. Bolha de item: às vezes um merge solta uma cópia extra numa bolha; dá para comprar com gemas antes que ela estoure
- [x] ⭐ 2. Baús e presentes no tabuleiro: abrir com toques (ou esperar o tempo) e soltar vários itens
- [x] ⭐ 3. Tarefas de reforma na cena: gastar estrelas dos pedidos para reformar a clínica por partes, com animação de obra, poeira e confete
- [x] ⭐ 4. Pedidos com tempo e pacientes VIP: recompensa maior, cronômetro no cartão
- [x] 5. Tesoura: divide um item em dois do nível de baixo
- [x] 6. Coringa: vira qualquer item do mesmo nível para completar um merge
- [x] 7. Geradores que sobem de nível e soltam itens melhores (melhoria com moedas)
- [x] 8. Livro de coleção com recompensa ao descobrir item novo
- [x] 9. Tarefas diárias e sequência de dias seguidos
- [ ] 10. Evento de tempo limitado com tabuleiro e prêmios próprios
- [x] 11. Inventário (guardar itens fora do tabuleiro)
- [x] 12. Vender item por moedas e recarregar energia com moedas
- [x] 13. Dica automática (dois itens iguais pulando) depois de um tempo parado
- [x] 14. Animações de pedido: itens voando até o paciente, troca para a cara feliz, corações e moedas voando até o contador

### Segunda leva (dezembro de 2026)
- [x] 20 funcionalidades dos jogos de referência: ver [FUNCIONALIDADES-NOVAS.md](FUNCIONALIDADES-NOVAS.md)

## Combina Pet (combinar 3)

### Já existe
- [x] Trocar peças vizinhas para combinar 3 ou mais
- [x] Peças especiais: linha (4 em fila), embrulho/bomba (L ou T), novelo arco-íris (5 em fila)
- [x] Combinar duas especiais entre si
- [x] Objetivos de pontos e de coletar peças, limite de jogadas e 3 estrelas
- [x] Cascatas, recomposição do tabuleiro e embaralhar quando não há jogada

### A fazer
- [x] ⭐ 5. Multiplicador de cascata: cada cascata seguida multiplica os pontos (x2, x3...), com texto de elogio na tela ("Que fofura!", "Incrível!")
- [x] ⭐ 6. Final com chuva de especiais: jogadas que sobram viram peças especiais que explodem e dão pontos extras
- [x] ⭐ 7. Obstáculos: gelo (1 ou 2 camadas sobre a peça), caixa de papelão (quebra com combinação ao lado), grade que prende a peça
- [x] ⭐ 8. Gelatina no fundo da casa: objetivo de limpar todas as casas marcadas
- [x] ⭐ 9. Ingredientes que descem: levar o remédio/brinquedo até a última linha
- [x] ⭐ 10. Ferramentas (boosters): martelo (quebra 1 peça), troca livre, embaralhar, +5 jogadas; também escolher especiais antes da fase
- [x] 11. Lama que se espalha se não for limpo
- [x] 12. Petisco na bolha (quadrado 2x2; flutua até um obstáculo)
- [x] 13. Fases com tempo em vez de jogadas
- [x] 14. Esteira e portais (peças entram por um lado e saem por outro)
- [x] 15. Tabuleiros com formatos diferentes (buracos, colunas separadas)
- [x] 16. Mapa de fases com caminho e estrelas
- [ ] 17. Vidas (tentativas) que recarregam com o tempo
- [x] 18. Peça com contagem regressiva (bomba-relógio)

### História e tela no padrão do gênero
- [x] Capítulos: domicílio, compra da clínica quebrada, reforma, inauguração
- [x] Cenas de conversa com retratos, expressões e fundos pintados
- [x] HUD com medalha de nível e anel de XP, energia com "+", tarefas do dia e da história
- [x] Pedidos com retrato grande, visto nos itens que você já tem e botão verde de atender
- [x] Tabuleiro com casas encostadas, itens grandes com contorno, casa verde no item pedido, cantoneiras na seleção
- [x] Barra de baixo com aba do item, dica com o nome do próximo item, lixeira e maleta
- [x] Pop-ups: item novo com a trilha da cadeia, nível, gerador, capítulo, energia, maleta, coleção, tarefas do dia

## Visual (os dois jogos)
- [x] Mais contraste entre itens e fundo do tabuleiro (casas mais escuras, contorno e sombra nos itens)
- [x] Ícones, botões e cores revisados seguindo a paleta FisioVet
- [x] Animações de toque, de merge, de explosão e de recompensa mais fortes (elástico, brilho, partículas)
- [x] Mascote salsicha animado no menu
