# Ilustrações dos personagens (IA no PC)

A Fabrine e os pacientes são ilustrações no estilo de filme de animação, geradas no PC com o **ComfyUI** (instalado em `C:\Users\RAMIRO\ComfyUI`) e o modelo **DreamShaper XL Lightning**. Nada sai do PC.

- `personagens.json`: o estilo comum e a descrição de cada personagem (em inglês, que o modelo entende melhor). Para mudar um personagem, mude o texto e gere de novo.
- `gerar.py`: manda as descrições para o ComfyUI, salva as imagens, tira o fundo (rembg) e monta uma folha com as variações para escolher.

```bat
cd C:\Users\RAMIRO\ComfyUI
venv\Scripts\python main.py --lowvram            :: deixe aberto
:: em outro terminal, na pasta do jogo:
C:\Users\RAMIRO\ComfyUI\venv\Scripts\python arte\ia\gerar.py fabrine -n 4
```

As imagens ficam em `arte/ia/saida/` (fora do git). A escolhida de cada personagem é copiada para `arte/renders/` e depois `arte/scripts/otimizar.py` gera a versão do jogo.

As raças de cachorro (`raca-<id>` em `personagens.json`, nomes e fichas em `src/data/racas.ts`) vão para o jogo por `racas.py`, que guarda a versão escolhida de cada uma em `escolhidas/racas/`. Algumas foram retocadas à mão (rabo sobrando, manchas na barriga): a versão certa é sempre a de `escolhidas/racas/`, então rode `racas.py` sem argumentos para refazer os arquivos do jogo. Ele também gera `paciente-<id>.webp`, o tamanho grande usado nos minigames.

Os personagens são originais: as descrições não citam nem imitam personagens de outros jogos.
