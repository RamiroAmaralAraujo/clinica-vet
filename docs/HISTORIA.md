# História em 10 capítulos

Resumo para consulta. O texto que o jogo mostra está em `src/data/historia.ts` (cenas) e `src/data/casos.ts` (casos especiais).
Os capítulos 1 a 4 são a história original; do 5 em diante, a continuação.

## 1. De casa em casa

Sem clínica, a Fabrine atende os pacientes na casa deles, de carro prateado.

Meta: Atenda 30 pacientes a domicílio.

Casos especiais:

- atendimento 5: A coluna do Pingo (Pingo, com Dona Lurdes)
- atendimento 10: O salto torto da Pipoca (Pipoca, com Téo)
- atendimento 15: Fubá caiu da prateleira (Fubá, com Marina)
- atendimento 20: O carona da moto (Caramelo, com Ceci)
- atendimento 25: O joelho da Duquesa (Duquesa, com Seu Raul)
- atendimento 30: A gata que saiu do ar (Vinheta, com Nina)

Cenas: `cena_intro`, `cena_chuva`, `cena_padaria`, `cena_ceci`, `cena_raul`, `cena_nina`.

## 2. A placa de vende-se

O Seu Antônio vende a clínica antiga para quem prometer cuidar dela.

Meta: Junte 7.500 moedas e resolva 3 casos difíceis.

Casos especiais:

- atendimento 8: A gata do forno a lenha (Canela, com Marina)
- atendimento 16: Entrega de madrugada (Caramelo, com Ceci)
- atendimento 24: A fila preferencial da Duquesa (Duquesa, com Seu Raul)

Cenas: `cena_vende_se`, `cena_prata_quebra`, `cena_jorge`.

## 3. Mãos à obra

A clínica está caindo aos pedaços. Cada tarefa de reforma deixa ela mais bonita.

Meta: Faça as 7 tarefas da reforma.

Casos especiais:

- depois da obra 1: Prego no meio da obra (Prego, com Mestre Jorge)
- depois da obra 3: O primeiro paciente da Bia (Nuvem, com Bia)
- depois da obra 5: Caramelo na piscina (Caramelo, com Ceci)
- depois da obra 6: A fiscal também tem cachorro (Cláusula, com Helena)

Cenas: `cena_compra`, `cena_sitio`, `cena_ramiro`, `cena_bia`, `cena_parque`, `cena_teo`, `cena_hidro`, `cena_vistoria`.

## 4. Portas abertas

A clínica foi inaugurada e a fila dobra a esquina.

Meta: Atenda 40 pacientes na clínica.

Casos especiais:

- atendimento 10: Pingo e a primeira fila (Pingo, com Dona Lurdes)
- atendimento 20: O filhote da caixa (Botão, com Bia)
- atendimento 30: O recorde da bola azul (Pipoca, com Téo)
- atendimento 40: Duquesa comeu o bolo da festa (Duquesa, com Seu Raul)

Cenas: `cena_inauguracao`, `cena_consultorio`, `cena_plantao`, `cena_bugs`, `cena_fisio`, `cena_petshop`, `cena_festa`.

**O Grande Apagão** (`src/data/apagao.ts`): logo depois da inauguração a rede velha queima, a energia vai a zero e a bateria guarda só 20. O Mestre Jorge conserta quatro postes, um por vez, com a ajuda dos atendimentos e minigames, até a bateria chegar a 100. Quem já jogava antes da versão 1.1.0 vive isso ao abrir a atualização, do capítulo 2 em diante. O apagão do temporal, no capítulo 7, é outro: lá foi raio.

## 5. O letreiro do outro lado da rua

A Rede Focinho Nobre abriu bem em frente, com consulta grátis e relógio na parede.

Meta: Atenda 40 pacientes e traga a rua de volta.

Casos especiais:

- atendimento 10: A única consulta do dia (Canela, com Marina)
- atendimento 20: O barato que saiu caro (Fubá, com Marina)
- atendimento 30: Estrela não quer levantar (Estrela, com Seu Antônio)
- atendimento 40: Entrevista com a Vinheta (Vinheta, com Nina)

Cenas: `cena_letreiro`, `cena_rede_abre`, `cena_medalha`, `cena_volta`, `cena_codigo`, `cena_pista_vitor`, `cena_pagina_rasgada`, `cena_otavia`.

## 6. A tosse do bairro

Uma tosse passa de cachorro em cachorro. A Rede fechou as portas e a fila veio para a sua calçada.

Meta: Atenda 40 pacientes e ache a origem da tosse.

Casos especiais:

- atendimento 10: A tosse do Caramelo (Caramelo, com Ceci)
- atendimento 20: Duquesa perde a voz (Duquesa, com Seu Raul)
- atendimento 30: Prego tosse no toldo (Prego, com Mestre Jorge)
- atendimento 40: A última tosse (Cláusula, com Helena)

Cenas: `cena_gripe`, `cena_radio`, `cena_toldo`, `cena_caixa_remedio`, `cena_mapa`, `cena_bebedouro`, `cena_cansaco`.

## 7. A noite do apagão

O temporal voltou, igual ao daquela noite. E alguém vai bater na porta.

Meta: Atenda 40 pacientes, com ou sem luz.

Casos especiais:

- atendimento 10: Prego e o gerador (Prego, com Mestre Jorge)
- atendimento 20: Estrela com medo do trovão (Estrela, com Seu Antônio)
- atendimento 28: A noite do apagão (Relâmpago, com Dr. Vítor)
- atendimento 40: A alta do Relâmpago (Relâmpago, com Dr. Vítor)

Cenas: `cena_calmaria`, `cena_gerador`, `cena_trovao`, `cena_sob_a_chuva`, `cena_apagao`, `cena_farol`, `cena_memoria`, `cena_demissao`.

## 8. Clínica sobre rodas

A ponte caiu e a vila do rio ficou isolada. Se o paciente não chega à clínica, a clínica vai até ele.

Meta: Atenda 45 pacientes pela estrada e pelo rio.

Casos especiais:

- atendimento 11: O cachorro que não comia (Remo, com Zeca)
- atendimento 22: A gata da enchente (Tainha, com Zeca)
- atendimento 34: Os coelhos ilhados (Maré, com Téo)
- atendimento 45: Prego inaugura a ponte (Prego, com Mestre Jorge)

Cenas: `cena_ponte`, `cena_reboque`, `cena_sem_relogio`, `cena_foto`, `cena_conta_avo`, `cena_ponte_nova`.

## 9. As medalhas azuis

A Rede quer derrubar o quarteirão. O bairro procura as 999 medalhas para provar o valor da rua.

Meta: Atenda 45 pacientes e reúna as medalhas.

Casos especiais:

- atendimento 11: Medalhas na quitanda (Duquesa, com Seu Raul)
- atendimento 22: Fubá roeu um cheque (Fubá, com Marina)
- atendimento 34: Ao vivo com a Vinheta (Vinheta, com Nina)
- atendimento 45: O carteiro das medalhas (Caramelo, com Ceci)

Cenas: `cena_votacao_marcada`, `cena_campanha`, `cena_medalhas`, `cena_site`, `cena_cheque`, `cena_raul_balanca`, `cena_997`.

## 10. A rua inteira

A Fabrine passou do limite e a votação está chegando. Agora é a vez de a rua cuidar dela.

Meta: Atenda 60 pacientes até a votação.

Casos especiais:

- atendimento 10: A primeira chefia da Bia (Nuvem, com Bia)
- atendimento 20: Consulta de trinta minutos (Relâmpago, com Dr. Vítor)
- atendimento 30: Pingo busca a doutora (Pingo, com Dona Lurdes)
- atendimento 40: Remo cruza a cidade (Remo, com Zeca)
- atendimento 50: A véspera da votação (Cláusula, com Helena)
- atendimento 60: A primeira consulta da Otávia (Duque Segundo, com Otávia Nobre)

Cenas: `cena_queda`, `cena_paciente`, `cena_bia_chefe`, `cena_repouso`, `cena_proposta_final`, `cena_exame`, `cena_resposta`, `cena_semana`, `cena_mutirao`, `cena_otavia_noite`, `cena_numero_um`, `cena_votacao`, `cena_final`.
