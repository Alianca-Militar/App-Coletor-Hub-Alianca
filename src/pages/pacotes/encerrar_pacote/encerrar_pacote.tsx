import { ArrowLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { mensagemDaBipagem, useRetorno } from "@/components/retorno/use_retorno";

import {
  SETORES_QUE_ENCERRAM,
  tempoDesde,
  useEncerrarPacote,
  usePacotesAbertos,
  type PacoteNaPreparacao,
} from "../iniciar_pacote/iniciar_pacote_api";

import "../iniciar_pacote/iniciar_pacote.css";
import "./encerrar_pacote.css";

/** Atualiza o "há quanto tempo" dos pacotes a cada 30 s. */
function useAgora() {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAgora(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return agora;
}

/**
 * Encerrar pacote (ex.: Preparação): lista os pacotes abertos; o operador toca no pacote e bipa o código
 * dele de novo. O pacote sai do setor (com a hora de fim) e vai esperar no estoque seguinte.
 */
export function EncerrarPacote() {
  const { posto } = usePosto();
  const estacao = posto?.estacao.id ?? 0;
  const { data: abertos, isPending, error } = usePacotesAbertos(estacao);
  const encerrar = useEncerrarPacote();
  const { retorno, certo, errado, limpar } = useRetorno();
  const [escolhido, setEscolhido] = useState<PacoteNaPreparacao | null>(null);
  const agora = useAgora();

  if (!posto || !SETORES_QUE_ENCERRAM.includes(posto.setor.codigo)) return <Navigate to="/" replace />;

  function aoLer(codigo: string) {
    if (!escolhido || encerrar.isPending) return;
    encerrar.mutate(
      { codigo, estacao, passagem: escolhido.id },
      {
        onSuccess: (pacote) => {
          certo(
            `${pacote.op} · pacote ${pacote.numero} encerrado`,
            `${tempoDesde(pacote.entrada_em, new Date(pacote.saida_em ?? Date.now()).getTime())} no setor`,
          );
          setEscolhido(null);
        },
        onError: (erro) => errado(mensagemDaBipagem(erro), `Código lido: ${codigo}`),
      },
    );
  }

  return (
    <div className="pagina-encerrar-pacote">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Encerrar pacote</h1>
      </header>

      <main>
        {escolhido ? (
          <>
            <section className="cartao pacote escolhido">
              <div className="titulo">
                <strong>{escolhido.op}</strong>
                <span>há {tempoDesde(escolhido.entrada_em, agora)}</span>
              </div>
              <p>
                Pacote {escolhido.numero}
                {escolhido.total ? `/${escolhido.total}` : ""} · {escolhido.sku} ·{" "}
                <b>{escolhido.quantidade} pç</b>
              </p>
              <button
                type="button"
                className="botao-secundario"
                onClick={() => {
                  setEscolhido(null);
                  limpar();
                }}
              >
                Trocar pacote
              </button>
            </section>
            <Leitor aoLer={aoLer} instrucao="Bipe o código deste pacote para encerrar" />
          </>
        ) : (
          <p className="instrucao">Toque no pacote que terminou.</p>
        )}

        <PainelRetorno retorno={retorno} enviando={encerrar.isPending} />

        {!escolhido && (
          <>
            {isPending && <p className="carregando-tela">Carregando…</p>}
            {error && (
              <div className="alerta-erro" role="alert">
                Não foi possível carregar os pacotes. Confira a conexão.
              </div>
            )}
            {abertos?.length === 0 && (
              <div className="cartao vazio">
                <p>Nenhum pacote aberto.</p>
                <Link to="/pacotes/iniciar">Iniciar um pacote</Link>
              </div>
            )}
            <nav className="lista-abertos">
              {abertos?.map((pacote) => (
                <button
                  key={pacote.id}
                  type="button"
                  className="cartao aberto"
                  onClick={() => {
                    setEscolhido(pacote);
                    limpar();
                  }}
                >
                  <div>
                    <strong>
                      {pacote.op} · Pacote {pacote.numero}
                      {pacote.total ? `/${pacote.total}` : ""}
                    </strong>
                    <span>
                      {pacote.sku} · {pacote.quantidade} pç
                    </span>
                    <small>
                      há {tempoDesde(pacote.entrada_em, agora)}
                      {pacote.entrada_por && ` · ${pacote.entrada_por}`}
                    </small>
                  </div>
                  <ChevronRight size={28} />
                </button>
              ))}
            </nav>
          </>
        )}
      </main>
    </div>
  );
}
