import { mensagemDeErro } from "@/shared";
import { useState, type ReactNode } from "react";

import { useMotivos } from "./embalar_op_api";

/**
 * Peças que faltam distribuídas pelos motivos (defeito, falta, outro), com observação. Só confirma quando a
 * soma fecha com o que falta. Usado no "Fechar OP" e na reconferência da caixa devolvida.
 */
export function MotivosDaDiferenca({
  titulo,
  texto,
  faltam,
  textoConfirmar,
  processando,
  erro,
  aoConfirmar,
  aoCancelar,
  semPar = false,
}: {
  titulo: string;
  texto: ReactNode;
  faltam: number;
  textoConfirmar: string;
  processando: boolean;
  erro: unknown;
  aoConfirmar: (perdas: Record<string, number>, observacao: string) => void;
  aoCancelar: () => void;
  /** Mostra o motivo "Sem par" (só nas OPs de conjunto). */
  semPar?: boolean;
}) {
  const { data: todos } = useMotivos();
  const motivos = todos?.filter((m) => semPar || m.valor !== "sem_par");
  const [quantidades, setQuantidades] = useState<Record<string, string>>({});
  const [observacao, setObservacao] = useState("");
  const soma = Object.values(quantidades).reduce((total, v) => total + (Number(v) || 0), 0);

  return (
    <section className="cartao fechar" role="dialog" aria-label={titulo}>
      <h2>{titulo}</h2>
      <p>{texto}</p>
      {faltam > 0 && (
        <>
          {motivos?.map((m) => (
            <label key={m.valor} className="motivo">
              <span>{m.rotulo}</span>
              <input
                inputMode="numeric"
                value={quantidades[m.valor] ?? ""}
                onChange={(e) =>
                  setQuantidades((atual) => ({ ...atual, [m.valor]: e.target.value.replace(/\D/g, "") }))
                }
              />
            </label>
          ))}
          <label className="campo">
            Observação
            <input maxLength={300} value={observacao} onChange={(e) => setObservacao(e.target.value)} />
          </label>
          <p className={soma === faltam ? "soma ok" : "soma"}>
            Somando {soma} de {faltam}
          </p>
        </>
      )}
      {erro ? (
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(erro)}
        </div>
      ) : null}
      <div className="botoes">
        <button
          type="button"
          className="botao-primario"
          disabled={soma !== faltam || processando}
          onClick={() =>
            aoConfirmar(
              Object.fromEntries(Object.entries(quantidades).map(([k, v]) => [k, Number(v) || 0])),
              observacao,
            )
          }
        >
          {processando ? "Salvando…" : textoConfirmar}
        </button>
        <button type="button" className="botao-secundario" onClick={aoCancelar}>
          Voltar
        </button>
      </div>
    </section>
  );
}
