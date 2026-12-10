import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { mensagemDaBipagem, useRetorno } from "@/components/retorno/use_retorno";

import { useBiparParte, useOcEmCorte, type EtiquetaDaOc, type ParteBipada } from "./bipar_partes_api";

import "./bipar_partes.css";

const sku = (e: EtiquetaDaOc) => [e.produto, e.cor, e.tamanho].filter(Boolean).join(" · ");

/**
 * Corte → Bipar partes → uma OC: bipar as etiquetas das partes desta OC (etiqueta de outra OC é recusada).
 * Na última etiqueta, o corte da OC fecha (data, hora e quem bipou).
 */
export function BiparPartes() {
  const id = Number(useParams().id);
  const { posto } = usePosto();
  const { data: oc, isPending, error } = useOcEmCorte(id);
  const bipar = useBiparParte(id);
  const { retorno, certo, errado } = useRetorno();
  const [ultima, setUltima] = useState<ParteBipada | null>(null);

  if (posto?.setor.codigo !== "corte") return <Navigate to="/" replace />;
  const estacao = posto.estacao.id;

  function aoLer(codigo: string) {
    if (bipar.isPending) return; // uma leitura por vez
    bipar.mutate(
      { codigo, estacao },
      {
        onSuccess: (parte) => {
          setUltima(parte);
          if (parte.fechou) certo(`${parte.oc}: corte fechado`, `Todas as ${parte.total} etiquetas bipadas`);
          else
            certo(
              `${parte.parte} · pacote ${parte.pacote}`,
              `Faltam ${parte.total - parte.bipadas} de ${parte.total}`,
            );
        },
        onError: (erro) => errado(mensagemDaBipagem(erro), `Código lido: ${codigo}`),
      },
    );
  }

  const total = ultima?.total ?? oc?.etiquetas ?? 0;
  const bipadas = ultima?.bipadas ?? oc?.bipadas ?? 0;
  const fechada = ultima?.fechou || oc?.status === "fechada";
  const progresso = total ? Math.round((bipadas / total) * 100) : 0;
  const faltam = oc?.lista.filter((e) => !e.bipada_em) ?? [];

  return (
    <div className="pagina-bipar-partes">
      <header>
        <Link to="/corte/bipar-partes" className="voltar">
          <ArrowLeft size={20} />
          OCs
        </Link>
        <h1>{oc?.codigo ?? "Bipar partes"}</h1>
      </header>

      <main>
        {isPending && <p className="carregando-tela">Carregando…</p>}
        {error && (
          <div className="alerta-erro" role="alert">
            Não foi possível carregar a OC. Confira a conexão.
          </div>
        )}

        {oc && (
          <>
            <section className="cartao resumo">
              <p className="referencia">
                {oc.referencia_codigo} · {oc.referencia_descricao}
              </p>
              <div className="titulo">
                <strong>
                  {bipadas} de {total}
                </strong>
                <span>etiquetas bipadas</span>
              </div>
              <div
                className={`progresso${fechada ? " completo" : ""}`}
                role="progressbar"
                aria-valuenow={progresso}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span style={{ width: `${progresso}%` }} />
              </div>
            </section>

            {fechada ? (
              <section className="cartao fechada">
                <CheckCircle2 size={48} />
                <strong>Corte da {oc.codigo} fechado</strong>
                <Link to="/corte/bipar-partes" className="botao-primario">
                  Escolher outra OC
                </Link>
              </section>
            ) : (
              <Leitor aoLer={aoLer} instrucao={`Bipe as etiquetas da ${oc.codigo}`} />
            )}

            <PainelRetorno retorno={retorno} enviando={bipar.isPending} />

            {!fechada && faltam.length > 0 && (
              <section className="cartao faltam">
                <h2>Faltam {faltam.length}</h2>
                <ul>
                  {faltam.map((e) => (
                    <li key={e.id}>
                      <strong>{e.parte}</strong>
                      <span>
                        {sku(e)} · pct {e.pacote}/{e.pacotes} · {e.pecas} un
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
