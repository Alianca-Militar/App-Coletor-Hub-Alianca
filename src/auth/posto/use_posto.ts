import { createContext, useContext } from "react";

import type { Posto } from "./posto_api";

export interface ContextoDoPosto {
  /** Setor e estação escolhidos neste aparelho (null = ainda não escolheu). */
  posto: Posto | null;
  escolher(posto: Posto | null): void;
}

/** Preenchido pelo <ProvedorPosto> (posto.tsx). */
export const ContextoPosto = createContext<ContextoDoPosto | null>(null);

export function usePosto(): ContextoDoPosto {
  const contexto = useContext(ContextoPosto);
  if (!contexto) throw new Error("usePosto precisa estar dentro do <ProvedorPosto>");
  return contexto;
}
