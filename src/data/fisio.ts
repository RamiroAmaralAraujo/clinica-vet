// Conteúdo da Fisioterapia na bola: a física do equilíbrio e a dificuldade de cada fase.
export const FISIO = {
  caiMurcha: 0.5, // com a bola murcha, escorrega antes
  murcha: 4.5, // segundos que ela fica murcha
  cai: 0.7, // inclinação (radianos) em que ele escorrega
  freio: 1.5,
  forca: 6.2, // empurrão do dedo no máximo
  quedas: 3, // na terceira queda, a sessão termina
  volta: 1.3, // segundos para subir de novo
  petisco: { perto: 0.11, segura: 0.28, dura: 5 }, // quão perto precisa chegar, por quanto tempo, e até quando fica no ar
  meta: 0.75, // parte dos petiscos que vale a estrela
  minimo: 0.5, // com menos que isto, a sessão não valeu
};

export function faseDaFisio(n: number) {
  return {
    segundos: Math.min(45, 22 + n * 2),
    murchaCada: n < 5 ? 0 : Math.max(9, 14 - n * 0.2), // de quantos em quantos segundos a bola murcha
    bambo: Math.min(3.4, 1.4 + n * 0.13), // o quanto a bola puxa para o lado em que ele já está
    empurrao: Math.min(1, 0.4 + n * 0.045), // giro de cada esbarrão
    cada: Math.max(2.6, 5.2 - n * 0.16), // segundos entre um esbarrão e outro
    petiscos: Math.min(9, 3 + Math.floor(n / 2)),
  };
}
