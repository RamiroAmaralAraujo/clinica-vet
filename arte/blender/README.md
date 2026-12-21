# Modelos 3D (Blender)

Todos os modelos do jogo são construídos por código Python no Blender, a partir de primitivas (esferas, cilindros, caixas, curvas) com chanfros e suavização. Cada entidade fica num arquivo `.blend` separado em `modelos/`, com as peças nomeadas em português (ex.: `Rolo`, `Faixa`, `Tampa`), prontas para editar à mão.

| Pasta | Conteúdo |
| --- | --- |
| `modelos/itens` | 24 itens das cadeias (curativos, remédios, pet shop), níveis 1 a 8 |
| `modelos/geradores` | Armário de curativos, Farmácia, Prateleira do pet shop |
| `modelos/pets` | Cachorro, gato, coelho, hamster, papagaio, tartaruga |
| `modelos/personagens` | Veterinária |
| `modelos/tabuleiro` | Caixa de papelão (casa bloqueada) e embalagem plástica (item embalado) |
| `modelos/hud` | Moeda, energia, estrela |
| `modelos/cenario` | Fachada isométrica da clínica, antes e depois da reforma |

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
- `itens.py`: os 24 itens. `extras.py`: geradores, pets, veterinária, peças do tabuleiro, ícones e cenário.
- Renders originais (512 px) ficam em `arte/renders/`.
