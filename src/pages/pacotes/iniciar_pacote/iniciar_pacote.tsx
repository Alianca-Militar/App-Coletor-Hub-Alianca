import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { mensagemDaBipagem, useRetorno } from "@/components/retorno/use_retorno";

import {
  SETORES_PACOTE,
  SETORES_QUE_ENCERRAM,
  useIniciarPacote,
  usePacotesAbertos,
  type PacoteNaPreparacao,
} from "./iniciar_pacote_api";

import "./iniciar_pacote.css";

function hora(iso: string) {
  return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/** Preparação, Produção...: bipar o código do pacote (folha da OP) ao pegar o pacote; marca a hora de início. */
export function IniciarPacote() {
  const { posto } = usePosto();
  const estacao = posto?.estacao.id ?? 0;
  const iniciar = useIniciarPacote();
  const { data: abertos } = usePacotesAbertos(estacao);
  const { retorno, certo, errado } = useRetorno();
  const [ultimo, setUltimo] = useState<PacoteNaPreparacao | null>(null);

  if (!posto || !SETORES_PACOTE.includes(posto.setor.codigo)) return <Navigate to="/" replace />;
  const encerra = SETORES_QUE_ENCERRAM.includes(posto.setor.codigo);

  function aoLer(codigo: string) {
    if (iniciar.isPending) return; // uma leitura por vez
    iniciar.mutate(
      { codigo, estacao },
      {
        onSuccess: (pacote) => {
          setUltimo(pacote);
          certo(`${pacote.op} · pacote ${pacote.numero}`, `${pacote.sku} · ${pacote.quantidade} pç`);
        },
        onError: (erro) => errado(mensagemDaBipagem(erro), `Código lido: ${codigo}`),
      },
    );
  }

  return (
    <div className="pagina-iniciar-pacote">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Iniciar pacote</h1>
      </header>

      <main>
        <Leitor aoLer={aoLer} instrucao="Bipe o código do pacote na folha da OP" />

        <PainelRetorno retorno={retorno} enviando={iniciar.isPending} />

        {ultimo && (
          <section className="cartao pacote">
            <div className="titulo">
              <strong>{ultimo.op}</strong>
              <span>início {hora(ultimo.entrada_em)}</span>
            </div>
            <p>
              Pacote {ultimo.numero}
              {ultimo.total ? `/${ultimo.total}` : ""} · {ultimo.sku} · <b>{ultimo.quantidade} pç</b>
            </p>
            <p className="descricao">
              {ultimo.referencia} · {ultimo.descricao}
            </p>
          </section>
        )}

        {encerra && abertos && abertos.length > 0 && (
          <Link to="/pacotes/encerrar" className="abertos">
            {abertos.length} pacote(s) abertos · encerrar
          </Link>
        )}
      </main>
    </div>
  );
}
