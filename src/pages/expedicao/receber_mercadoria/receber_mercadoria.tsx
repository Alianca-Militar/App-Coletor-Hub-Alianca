import { ArrowLeft, Check, CheckCircle2, Undo2 } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { mensagemDaBipagem, useRetorno } from "@/components/retorno/use_retorno";

import {
  useAbrirCaixa,
  useDevolverCaixa,
  useProvarPeca,
  useReceberCaixa,
  type CaixaRecebida,
} from "./receber_mercadoria_api";

import "./receber_mercadoria.css";

type Etapa = "conferir" | "provar" | "devolver";

/**
 * Expedição → Receber mercadoria: bipa a caixa, confere a quantidade de cada SKU, bipa 1 peça (EAN) de cada
 * SKU para provar o produto; provado tudo, a caixa dá entrada no estoque. Não conferiu: volta para a embalagem.
 */
export function ReceberMercadoria() {
  const { posto } = usePosto();
  const estacao = posto?.estacao.id ?? 0;
  const [caixa, setCaixa] = useState<CaixaRecebida | null>(null);
  const [etapa, setEtapa] = useState<Etapa>("conferir");
  const [provados, setProvados] = useState<Record<number, string>>({}); // item → EAN bipado
  const [observacao, setObservacao] = useState("");
  const [ultima, setUltima] = useState<{ caixa: string; texto: string } | null>(null);
  const { retorno, certo, errado, limpar } = useRetorno();
  const abrir = useAbrirCaixa();
  const provar = useProvarPeca();
  const devolver = useDevolverCaixa();
  const receber = useReceberCaixa();
  const enviando = abrir.isPending || provar.isPending || receber.isPending || devolver.isPending;

  if (posto?.setor.codigo !== "expedicao") return <Navigate to="/" replace />;

  function recomecar() {
    setCaixa(null);
    setEtapa("conferir");
    setProvados({});
    setObservacao("");
  }

  function aoLer(codigo: string) {
    if (enviando) return; // uma leitura por vez
    if (!caixa) {
      abrir.mutate(
        { codigo, estacao },
        {
          onSuccess: (nova) => {
            setCaixa(nova);
            setUltima(null);
            certo(`${nova.caixa} · ${nova.op}`, `Confira: ${nova.pecas} peças na caixa`);
          },
          onError: (e) => errado(mensagemDaBipagem(e), `Código lido: ${codigo}`),
        },
      );
      return;
    }
    provar.mutate(
      { caixa: caixa.id, codigo, estacao },
      {
        onSuccess: (linha) => {
          const novos = { ...provados, [linha.item]: codigo };
          setProvados(novos);
          const faltam = caixa.itens.filter((i) => !novos[i.item]);
          if (faltam.length > 0) {
            certo(
              `${linha.sku || linha.produto} conferido`,
              `Falta bipar: ${faltam.map((i) => i.sku || i.produto).join(", ")}`,
            );
            return;
          }
          receber.mutate(
            { caixa: caixa.id, estacao, eans: Object.values(novos) },
            {
              onSuccess: (recebida) => {
                certo(`${recebida.caixa}: entrada no estoque`, `${recebida.pecas} peças · ${recebida.op}`);
                setUltima({
                  caixa: recebida.caixa,
                  texto: `${recebida.pecas} peças da ${recebida.op} no estoque`,
                });
                recomecar();
              },
              onError: (e) => errado(mensagemDaBipagem(e)),
            },
          );
        },
        onError: (e) => errado(mensagemDaBipagem(e), `Código lido: ${codigo}`),
      },
    );
  }

  function devolverCaixa() {
    if (!caixa) return;
    devolver.mutate(
      { caixa: caixa.id, estacao, observacao },
      {
        onSuccess: (devolvida) => {
          errado(`${devolvida.caixa} devolvida`, "A caixa volta para a embalagem conferir");
          setUltima({ caixa: devolvida.caixa, texto: "devolvida para a embalagem (não entrou no estoque)" });
          recomecar();
        },
        onError: (e) => errado(mensagemDaBipagem(e)),
      },
    );
  }

  const instrucao = !caixa ? "Bipe a etiqueta da caixa que chegou" : "Bipe 1 peça (EAN) de cada produto";

  return (
    <div className="pagina-receber-mercadoria">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Receber mercadoria</h1>
      </header>

      <main>
        {caixa && (
          <section className="cartao caixa">
            <div className="titulo">
              <strong>{caixa.caixa}</strong>
              <span>{caixa.op}</span>
            </div>
            <p className="descricao">
              {caixa.referencia} · {caixa.descricao}
            </p>
            {caixa.reconferida_em && (
              <p className="aviso">
                A embalagem reconferiu esta caixa depois de uma devolução: confira com atenção.
              </p>
            )}
            <p className="instrucao">
              {etapa === "conferir" ? "Conte as peças. Deveria ter:" : "Conferido. Bipe 1 peça de cada:"}
            </p>
            <ul className="itens">
              {caixa.itens.map((linha) => (
                <li key={linha.item} className={provados[linha.item] ? "provado" : ""}>
                  <span>
                    {provados[linha.item] && <Check size={18} />}
                    {linha.sku || linha.produto}
                  </span>
                  <b>{linha.quantidade} pç</b>
                  {!linha.ean && <small>sem EAN no SAP</small>}
                </li>
              ))}
            </ul>
            <p className="total">Total: {caixa.pecas} peças</p>

            {etapa === "conferir" && (
              <div className="botoes">
                <button type="button" className="botao-primario" onClick={() => setEtapa("provar")}>
                  <Check size={18} />
                  Quantidade confere
                </button>
                <button
                  type="button"
                  className="botao-secundario perigo"
                  onClick={() => setEtapa("devolver")}
                >
                  Não confere
                </button>
              </div>
            )}

            {etapa === "devolver" && (
              <div className="devolver">
                <label className="campo">
                  O que deu diferente? <span className="opcional">(opcional)</span>
                  <input
                    maxLength={300}
                    value={observacao}
                    placeholder="Ex.: contei 10 peças"
                    onChange={(e) => setObservacao(e.target.value)}
                  />
                </label>
                <div className="botoes">
                  <button
                    type="button"
                    className="botao-primario perigo-cheio"
                    disabled={devolver.isPending}
                    onClick={devolverCaixa}
                  >
                    <Undo2 size={18} />
                    Devolver para a embalagem
                  </button>
                  <button type="button" className="botao-secundario" onClick={() => setEtapa("conferir")}>
                    Voltar
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              className="botao-link trocar"
              onClick={() => {
                recomecar();
                limpar();
              }}
            >
              Trocar caixa
            </button>
          </section>
        )}

        {(!caixa || etapa === "provar") && <Leitor aoLer={aoLer} instrucao={instrucao} />}

        <PainelRetorno retorno={retorno} enviando={enviando} />

        {!caixa && ultima && (
          <section className="cartao ultima">
            <CheckCircle2 size={22} />
            <span>
              <b>{ultima.caixa}</b> {ultima.texto}
            </span>
          </section>
        )}
      </main>
    </div>
  );
}
