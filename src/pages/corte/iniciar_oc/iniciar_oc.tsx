import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { mensagemDaBipagem, useRetorno } from "@/components/retorno/use_retorno";

import { useIniciarOc, type OcIniciada } from "./iniciar_oc_api";

import "./iniciar_oc.css";

function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/** Corte: bipar o código da OC (impresso no risco) para começar o corte, com o horário de início. */
export function IniciarOc() {
  const { posto } = usePosto();
  const iniciar = useIniciarOc();
  const { retorno, certo, errado } = useRetorno();
  const [ultima, setUltima] = useState<OcIniciada | null>(null);

  if (posto?.setor.codigo !== "corte") return <Navigate to="/" replace />;
  const estacao = posto.estacao.id;

  function aoLer(codigo: string) {
    if (iniciar.isPending) return; // uma leitura por vez
    iniciar.mutate(
      { codigo, estacao },
      {
        onSuccess: (oc) => {
          setUltima(oc);
          certo(`${oc.codigo}: corte iniciado`, `${oc.referencia_codigo} · ${oc.pecas} peças`);
        },
        onError: (erro) => errado(mensagemDaBipagem(erro), `Código lido: ${codigo}`),
      },
    );
  }

  return (
    <div className="pagina-iniciar-oc">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Iniciar corte</h1>
      </header>

      <main>
        <Leitor aoLer={aoLer} instrucao="Bipe o código da OC no risco" />

        <PainelRetorno retorno={retorno} enviando={iniciar.isPending} />

        {ultima && (
          <section className="cartao oc">
            <div className="titulo">
              <strong>{ultima.codigo}</strong>
              <span>início {hora(ultima.iniciada_em)}</span>
            </div>
            <p>
              {ultima.referencia_codigo} · {ultima.referencia_descricao}
            </p>
            <ul>
              {ultima.itens.map((item) => (
                <li key={item.id}>
                  {[item.cor, item.tamanho].filter(Boolean).join(" ") || "Sem grade"}
                  <strong>{item.quantidade}</strong>
                </li>
              ))}
            </ul>
            <p className="total">Total: {ultima.pecas} peças</p>
          </section>
        )}
      </main>
    </div>
  );
}
