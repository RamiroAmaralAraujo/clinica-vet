// Gerado por arte/scripts/domicilio_jogo.py a partir do render do Blender (arte/blender/domicilio.py). Não edite à mão.

/** Esquinas da estrada, da entrada (embaixo) até a saída (no alto), em px lógicos da tela. */
export const ESQUINAS = [{ x: -115.4, y: 1185.5 }, { x: 636.6, y: 922.2 }, { x: 202.9, y: 612.6 }, { x: 645.3, y: 457.7 }, { x: -222.0, y: -161.6 }];

/** Onde o carro para, a porta de cada casa e o ponto mais alto dela (para o balão). */
export const PARADAS = {
  lurdes: { carro: { x: 393.3, y: 1007.4 }, porta: { x: 363.9, y: 986.4 }, alto: { x: 297.3, y: 789.2 } },
  teo: { carro: { x: 518.9, y: 838.2 }, porta: { x: 716.0, y: 823.6 }, alto: { x: 652.5, y: 628.6 } },
  marina: { carro: { x: 364.0, y: 727.6 }, porta: { x: 267.6, y: 814.1 }, alto: { x: 202.5, y: 618.0 } },
  ceci: { carro: { x: 379.9, y: 550.6 }, porta: { x: 329.2, y: 523.9 }, alto: { x: 268.8, y: 270.3 } },
  raul: { carro: { x: 503.7, y: 507.3 }, porta: { x: 671.4, y: 636.4 }, alto: { x: 609.5, y: 442.6 } },
  nina: { carro: { x: 453.3, y: 320.6 }, porta: { x: 668.9, y: 319.2 }, alto: { x: 599.2, y: 119.8 } },
} as const;
