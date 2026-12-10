import { CircleCheck, CircleX, Loader } from "lucide-react";

import type { Retorno } from "./use_retorno";

import "./retorno.css";

/**
 * Resultado da última bipagem, grande e colorido: verde = aceita, vermelho = recusada (com o motivo).
 * A tela inteira pisca na cor, para ser visto de longe.
 */
export function PainelRetorno({ retorno, enviando }: { retorno: Retorno | null; enviando?: boolean }) {
  if (enviando) {
    return (
      <div className="painel-retorno enviando" role="status">
        <Loader size={40} className="girando" />
        <strong>Registrando…</strong>
      </div>
    );
  }
  if (!retorno) return null;

  return (
    <>
      <div
        key={`flash-${retorno.id}`}
        className={`flash-retorno ${retorno.ok ? "certo" : "errado"}`}
        aria-hidden
      />
      <div
        key={retorno.id}
        className={`painel-retorno ${retorno.ok ? "certo" : "errado"}`}
        role={retorno.ok ? "status" : "alert"}
      >
        {retorno.ok ? <CircleCheck size={48} /> : <CircleX size={48} />}
        <div>
          <strong>{retorno.titulo}</strong>
          {retorno.detalhe && <span>{retorno.detalhe}</span>}
        </div>
      </div>
    </>
  );
}
