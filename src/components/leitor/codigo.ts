/** De onde veio a leitura. */
export type OrigemLeitura = "leitor" | "camera" | "digitado";

/**
 * Limpa o que o leitor mandou: tira caracteres de controle (prefixos/sufixos que alguns leitores enviam)
 * e espaços, e passa para maiúsculas (CX00001, OP...). Vazio = leitura descartada.
 */
export function limparCodigo(bruto: string): string {
  return [...bruto]
    .filter((c) => c >= " " && c !== "\u007f")
    .join("")
    .trim()
    .toUpperCase();
}

/** O foco está num campo onde a pessoa digita (que não é o leitor)? */
export function campoDeDigitacao(elemento: Element | null): boolean {
  return (
    elemento instanceof HTMLInputElement ||
    elemento instanceof HTMLTextAreaElement ||
    elemento instanceof HTMLSelectElement ||
    (elemento instanceof HTMLElement && elemento.isContentEditable)
  );
}

/**
 * Por que a câmera não abre aqui (null: pode abrir). O navegador só libera a câmera em HTTPS (ou localhost).
 * A leitura do código funciona em qualquer navegador: sem o leitor nativo, usa o da biblioteca barcode-detector.
 */
export function motivoSemCamera(): string | null {
  if (!window.isSecureContext) {
    return "A câmera só funciona com o app aberto em HTTPS. Para testar no celular, use npm run dev:celular.";
  }
  if (!navigator.mediaDevices?.getUserMedia) return "Este navegador não dá acesso à câmera.";
  return null;
}
