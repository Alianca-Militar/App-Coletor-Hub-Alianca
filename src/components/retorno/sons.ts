/**
 * Sons da bipagem, gerados na hora (Web Audio): não depende de arquivo de áudio nem de rede.
 * Certo = um bipe agudo e curto. Errado = três toques graves, bem diferentes do certo,
 * para o operador perceber sem olhar a tela.
 */

let contexto: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    contexto ??= new AudioContext();
    // O navegador só libera o som depois de uma interação (toque ou tecla do leitor).
    if (contexto.state === "suspended") void contexto.resume();
    return contexto;
  } catch {
    return null;
  }
}

function tom(ctx: AudioContext, frequencia: number, inicio: number, duracao: number, forma: OscillatorType) {
  const oscilador = ctx.createOscillator();
  const volume = ctx.createGain();
  oscilador.type = forma;
  oscilador.frequency.value = frequencia;
  const t0 = ctx.currentTime + inicio;
  volume.gain.setValueAtTime(0.0001, t0);
  volume.gain.exponentialRampToValueAtTime(0.35, t0 + 0.01);
  volume.gain.exponentialRampToValueAtTime(0.0001, t0 + duracao);
  oscilador.connect(volume).connect(ctx.destination);
  oscilador.start(t0);
  oscilador.stop(t0 + duracao + 0.02);
}

export function somCerto() {
  const ctx = audio();
  if (ctx) tom(ctx, 1800, 0, 0.12, "sine");
  navigator.vibrate?.(60);
}

export function somErrado() {
  const ctx = audio();
  if (ctx) for (const i of [0, 1, 2]) tom(ctx, 220, i * 0.18, 0.14, "square");
  navigator.vibrate?.([200, 80, 200, 80, 200]);
}
