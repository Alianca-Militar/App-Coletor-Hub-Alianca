import { RefreshCw } from "lucide-react";
import { useRegisterSW } from "virtual:pwa-register/react";

import "./atualizacao.css";

/** Confere de tempos em tempos se há versão nova publicada no servidor. */
const INTERVALO_VERIFICACAO_MS = 15 * 60 * 1000;

/**
 * Aviso de versão nova do app. Não recarrega sozinho para não interromper uma bipagem:
 * o operador toca em "Atualizar" quando terminar.
 */
export function Atualizacao() {
  const {
    needRefresh: [temVersaoNova],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (registro) setInterval(() => void registro.update(), INTERVALO_VERIFICACAO_MS);
    },
  });

  if (!temVersaoNova) return null;

  return (
    <div className="aviso-atualizacao" role="status">
      <span>Nova versão do app disponível.</span>
      <button className="botao botao-destaque" onClick={() => void updateServiceWorker(true)}>
        <RefreshCw size={18} />
        Atualizar
      </button>
    </div>
  );
}
