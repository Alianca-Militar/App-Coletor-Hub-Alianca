import { useCallback, useMemo, useState, type ReactNode } from "react";

import type { Posto } from "./posto_api";
import { ContextoPosto } from "./use_posto";

// O posto fica no aparelho (não no usuário): o coletor costuma ficar sempre na mesma estação,
// então o próximo operador já encontra a estação escolhida. Ao abrir, a rota confere se ainda vale.
const CHAVE_LOCAL = "hub.coletor.posto";

function lerSalvo(): Posto | null {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_LOCAL) ?? "null") as Posto | null;
    return salvo?.setor?.id && salvo.estacao?.id ? salvo : null;
  } catch {
    return null;
  }
}

export function ProvedorPosto({ children }: { children: ReactNode }) {
  const [posto, setPosto] = useState<Posto | null>(lerSalvo);

  const escolher = useCallback((novo: Posto | null) => {
    setPosto(novo);
    try {
      if (novo) localStorage.setItem(CHAVE_LOCAL, JSON.stringify(novo));
      else localStorage.removeItem(CHAVE_LOCAL);
    } catch {
      // sem localStorage: vale só até fechar o app
    }
  }, []);

  const valor = useMemo(() => ({ posto, escolher }), [posto, escolher]);
  return <ContextoPosto.Provider value={valor}>{children}</ContextoPosto.Provider>;
}
