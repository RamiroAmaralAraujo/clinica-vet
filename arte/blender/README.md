# Modelos 3D (Blender)

Todos os modelos do jogo são construídos por código Python no Blender, a partir de primitivas (esferas, cilindros, caixas, curvas) com chanfros e suavização. Cada entidade fica num arquivo `.blend` separado em `modelos/`, com as peças nomeadas em português (ex.: `Rolo`, `Faixa`, `Tampa`), prontas para editar à mão.

| Pasta | Conteúdo |
| --- | --- |
| `modelos/itens` | 24 itens das cadeias (curativos, remédios, pet shop), níveis 1 a 8 |
| `modelos/geradores` | Armário de curativos, Farmácia, Prateleira do pet shop |
| `modelos/tabuleiro` | Caixa de papelão (casa bloqueada) e embalagem plástica (item embalado) |
| `modelos/hud` | Moeda, energia, estrela |
| `modelos/cenario` | Fachada isométrica da clínica, antes e depois da reforma |
| `modelos/combina` | Peças do minigame Combina Pet: ossinho, peixinho, patinha, cenoura, coração, folhinha e o novelo arco-íris |
| `modelos/mascote` | Mascote da clínica (salsicha na bola de fisioterapia) com as animações "parado" e "feliz" |

## Abrir

Instale o **Blender 5.3** (os arquivos foram salvos nessa versão) e abra qualquer `.blend`. A câmera, as luzes e o render (Cycles) já estão configurados: `F12` renderiza igual ao jogo.

## Gerar de novo

```bash
# no terminal, dentro de arte/blender
blender -b -P gerar.py -- petshop-8      # um modelo
blender -b -P gerar.py                   # todos
python ../scripts/otimizar.py            # copia os renders para public/assets no tamanho do jogo
```

- `lib.py`: câmera ortográfica 3/4, luzes (principal quente, preenchimento frio, contraluz), materiais e ferramentas de modelagem.
- `itens.py`: os 24 itens. `extras.py`: geradores, peças do tabuleiro, ícones e cenário.
- `construcao_sprites.py`: os objetos do modo construção, em cada giro, com a câmera do mapa; depois `python3 ../scripts/construcao_jogo.py`. Roda também com `pip install bpy`.
- `cidade_pecas.py` e `chao_cidade.py`: os prédios dos minigames (`marcos.py`), as casas, os enfeites de Natal (`praca_natal.py`) e o chão da cidade; depois `python ../scripts/cidade_jogo.py`. `cidade_sprites.py` faz quem anda, com chapéu ou gorro (`ACESSORIO`); depois `python ../scripts/mundo_jogo.py`.
- `combina.py`: as peças do Combina Pet, em cores bem diferentes entre si para dar para reconhecer de relance. O coração é feito com metaballs (bolhas que se fundem) para sair liso e redondinho.
- `recompensas.py`: cesta de doações (gerador), cadeia das moedas (níveis 1 a 5) e ícones de prêmios do HUD (cofrinho, figurinhas, troféu, calendário, roleta, bandeira, passe e turbo).
- Para exportar só algumas imagens, sem refazer as outras: `python ../scripts/otimizar.py moedas-1.png hud-cofre.png`.
- `mascote.py`: o mascote animado. Gera os quadros em `arte/renders/mascote/quadros/`; depois `python ../scripts/mascote_folhas.py` monta as folhas do jogo em `public/assets/mascote/` e as prévias em GIF.
- Os ícones do menu (`arte/renders/menu/`) são montados por `arte/scripts/icones_minigames.py` a partir dos renders.
- A Fabrine e os pacientes do jogo agora são ilustrações geradas no PC (veja `arte/ia/README.md`). `fabrine.py` e `pets.py` ficam como a versão 3D anterior, para consulta; não entram no `gerar.py`.
- `fabrine.py`: a personagem principal (versão 3D). Cabeça esculpida a partir de uma esfera, olhos de animação, boca "colada" no rosto, cabelo em mechas largas com degradê (raiz escura, pontas mel), pijama vinho com decote desenhado no material.
- `pets.py`: os pacientes. Cada parte do corpo é um objeto com sua cor e o pelo (partículas de cabelo) nasce dela; `pelo()` controla comprimento, quantidade e caimento.
- Ferramentas orgânicas em `lib.py`: `mecha()` (tubo com largura variável ao longo de uma curva, para cabelo, orelhas, braços e caudas), `torno()` (sólido de revolução para troncos e pescoços) e `colar()` (gruda peças finas na superfície).
- O pelo deixa o render mais lento (30 a 60 s por pet no processador).
- Renders originais (512 px) ficam em `arte/renders/`.
