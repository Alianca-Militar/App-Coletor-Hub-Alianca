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

/** Câmera disponível como alternativa: precisa do BarcodeDetector (Chrome do Android) e de câmera. */
export function cameraDisponivel(): boolean {
  return "BarcodeDetector" in window && !!navigator.mediaDevices?.getUserMedia;
}
