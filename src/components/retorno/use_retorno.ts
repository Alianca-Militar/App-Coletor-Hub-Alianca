import { ErroApi, mensagemDeErro } from "@/shared";
import { useCallback, useState } from "react";

import { somCerto, somErrado } from "./sons";

export interface Retorno {
  ok: boolean;
  titulo: string;
  detalhe?: string;
  /** Muda a cada bipagem: reinicia a animação mesmo quando a mensagem é igual à anterior. */
  id: number;
}

/** Texto do erro de uma bipagem: o que o servidor explicou, ou o problema de conexão. */
export function mensagemDaBipagem(erro: unknown): string {
  if (erro instanceof ErroApi) return mensagemDeErro(erro, "O servidor recusou a leitura. Bipe de novo.");
  return "Sem conexão: a leitura não foi registrada. Bipe de novo.";
}

/**
 * Retorno de cada bipagem: som, vibração e o painel colorido (<PainelRetorno>).
 * O último resultado fica na tela até a próxima leitura.
 */
export function useRetorno() {
  const [retorno, setRetorno] = useState<Retorno | null>(null);

  const certo = useCallback((titulo: string, detalhe?: string) => {
    somCerto();
    setRetorno({ ok: true, titulo, detalhe, id: Date.now() });
  }, []);

  const errado = useCallback((titulo: string, detalhe?: string) => {
    somErrado();
    setRetorno({ ok: false, titulo, detalhe, id: Date.now() });
  }, []);

  const limpar = useCallback(() => setRetorno(null), []);

  return { retorno, certo, errado, limpar };
}
