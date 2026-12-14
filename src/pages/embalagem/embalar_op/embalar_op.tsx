import { ArrowLeft, Box, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { mensagemDaBipagem, useRetorno } from "@/components/retorno/use_retorno";

import {
  motivoDaRecusa,
  useAbrirOp,
  useAbrirReconferencia,
  useApontamentoParcial,
  useConcluirReconferencia,
  useEmbalarPeca,
  useFecharOp,
  useReconferirPeca,
  useVincularCaixa,
  type EstadoEmbalagem,
  type EstadoReconferencia,
} from "./embalar_op_api";
import { MotivosDaDiferenca } from "./motivos_diferenca";

import "./embalar_op.css";

/**
 * Embalagem (fecha a OP): bipa a OP → bipa a caixa → bipa o EAN de cada peça. Quando bipa tudo, a OP fecha.
 * Apontamento parcial libera a caixa para a expedição; "Fechar OP" fecha faltando peças, com os motivos.
 */
export function EmbalarOp() {
  const { posto } = usePosto();
  const estacao = posto?.estacao.id ?? 0;
  const [estado, setEstado] = useState<EstadoEmbalagem | null>(null);
  const [confirmarParcial, setConfirmarParcial] = useState(false);
  const [fechando, setFechando] = useState(false);
  const { retorno, certo, errado, limpar } = useRetorno();
  const abrir = useAbrirOp();
  const caixa = useVincularCaixa();
  const peca = useEmbalarPeca();
  const parcial = useApontamentoParcial();
  const abrirReconf = useAbrirReconferencia();
  const reconferir = useReconferirPeca();
  const [reconf, setReconf] = useState<EstadoReconferencia | null>(null);
  const enviando =
    abrir.isPending || caixa.isPending || peca.isPending || abrirReconf.isPending || reconferir.isPending;

  if (posto?.setor.codigo !== "embalagem") return <Navigate to="/" replace />;

  const erro = (codigo: string) => (e: unknown) => errado(mensagemDaBipagem(e), `Código lido: ${codigo}`);

  function aoLer(codigo: string) {
    if (enviando) return; // uma leitura por vez
    // O que foi bipado decide a ação: OP… abre (ou troca) a OP; CX… é a caixa; o resto é o EAN da peça.
    const ehOp = codigo.startsWith("OP");
    const ehCaixa = codigo.startsWith("CX");
    if (ehCaixa && (reconf || !estado || estado.fechada)) {
      iniciarReconferencia(codigo);
    } else if (reconf && !ehOp) {
      reconferir.mutate(
        { caixa: reconf.id, codigo, estacao },
        {
          onSuccess: (novo) => {
            setReconf(novo);
            certo(`Peça conferida`, `${novo.reconferidas}/${novo.esperadas} na ${novo.caixa}`);
          },
          onError: erro(codigo),
        },
      );
    } else if (!estado || estado.fechada || ehOp) {
      setReconf(null);
      abrir.mutate(
        { codigo, estacao },
        {
          onSuccess: (novo) => {
            setEstado(novo);
            certo(`${novo.op.codigo} aberta`, `${novo.embaladas}/${novo.total} peças embaladas`);
          },
          onError: erro(codigo),
        },
      );
    } else if (!estado.caixa || ehCaixa) {
      caixa.mutate(
        { op: estado.op.id, codigo, estacao },
        {
          onSuccess: (novo) => {
            setEstado(novo);
            certo(`${novo.caixa?.codigo} vinculada`, "Agora bipe o EAN das peças");
          },
          onError: (e) =>
            motivoDaRecusa(e) === "caixa_devolvida" ? iniciarReconferencia(codigo) : erro(codigo)(e),
        },
      );
    } else {
      peca.mutate(
        { op: estado.op.id, codigo, estacao },
        {
          onSuccess: (novo) => {
            setEstado(novo);
            if (novo.fechou) certo(`${novo.op.codigo} fechada`, `Todas as ${novo.total} peças embaladas`);
            else
              certo(
                `${novo.peca?.sku || novo.peca?.produto} na caixa`,
                `${novo.embaladas}/${novo.total} peças`,
              );
          },
          onError: erro(codigo),
        },
      );
    }
  }

  /** Caixa devolvida pela expedição: abre (ou retoma) a reconferência dela. */
  function iniciarReconferencia(codigo: string) {
    abrirReconf.mutate(
      { codigo, estacao },
      {
        onSuccess: (novo) => {
          setReconf(novo);
          certo(`Reconferir ${novo.caixa}`, `${novo.op}: bipe cada peça que está na caixa`);
        },
        onError: erro(codigo),
      },
    );
  }

  function liberarCaixa() {
    if (!estado) return;
    parcial.mutate(
      { op: estado.op.id, estacao },
      {
        onSuccess: (novo) => {
          setEstado(novo);
          setConfirmarParcial(false);
          certo(`${novo.liberada?.codigo} liberada`, `${novo.liberada?.pecas} peças para a expedição`);
        },
        onError: (e) => {
          setConfirmarParcial(false);
          errado(mensagemDaBipagem(e));
        },
      },
    );
  }

  const instrucao = reconf
    ? "Bipe o EAN de cada peça da caixa"
    : !estado || estado.fechada
      ? "Bipe o código da OP"
      : !estado.caixa
        ? "Bipe a etiqueta da caixa (CX...)"
        : estado.conjunto?.ops.some((o) => !o.na_embalagem)
          ? `Bipe também a OP ${estado.conjunto.ops.find((o) => !o.na_embalagem)?.codigo} (a outra parte do conjunto)`
          : estado.conjunto
            ? "Bipe o EAN do conjunto (casaco + calça juntos)"
            : "Bipe o EAN de cada peça";

  return (
    <div className="pagina-embalar-op">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Embalar OP</h1>
      </header>

      <main>
        {reconf && (
          <Reconferencia
            reconf={reconf}
            estacao={estacao}
            aoSair={() => {
              setReconf(null);
              limpar();
            }}
            aoConcluir={(final) => {
              setReconf(null);
              certo(`${final.caixa} reconferida`, `Volta para a expedição com ${final.pecas ?? 0} peças`);
            }}
          />
        )}

        {!reconf && estado && (
          <section className={`cartao op${estado.fechada ? " fechada" : ""}`}>
            <div className="titulo">
              <strong>{estado.op.codigo}</strong>
              <span className="progresso-texto">
                {estado.embaladas}/{estado.total} pç
              </span>
            </div>
            <p className="descricao">
              {estado.op.referencia} · {estado.op.descricao}
            </p>
            <div className="barra">
              <span style={{ width: `${estado.total ? (estado.embaladas / estado.total) * 100 : 0}%` }} />
            </div>
            <ul className="itens">
              {estado.itens.map((item) => (
                <li key={item.id} className={item.embalada >= item.quantidade ? "completo" : ""}>
                  <span>{item.sku || item.produto}</span>
                  <b>
                    {item.embalada}/{item.quantidade}
                  </b>
                  {!item.ean && <small>sem EAN no SAP</small>}
                </li>
              ))}
            </ul>
            {estado.conjunto && <ConjuntoDaOp conjunto={estado.conjunto} />}
            {estado.caixa && (
              <p className="caixa-aberta">
                <Box size={18} />
                {estado.caixa.codigo} · {estado.caixa.pecas} pç nesta caixa
                {estado.caixas.length > 0 && ` (${estado.caixas.length + 1}ª caixa desta OP)`}
              </p>
            )}
            {estado.caixas.length > 0 && (
              <p className="caixas-liberadas">
                Liberadas: {estado.caixas.map((c) => `${c.codigo} (${c.pecas} pç)`).join(" · ")}
              </p>
            )}
          </section>
        )}

        {reconf ? null : estado?.fechada ? (
          <section className="cartao fim">
            <CheckCircle2 size={44} />
            <strong>{estado.op.codigo} fechada</strong>
            <span>Bipe a próxima OP para continuar.</span>
          </section>
        ) : (
          estado &&
          !estado.caixa && (
            <section className="cartao pedir-caixa" role="dialog" aria-label="Selecione a caixa">
              <Box size={36} />
              <strong>Selecione a caixa</strong>
              <span>Bipe a etiqueta da caixa que vai receber as peças desta OP.</span>
            </section>
          )
        )}

        {!fechando && <Leitor aoLer={aoLer} ativo={!confirmarParcial} instrucao={instrucao} />}

        <PainelRetorno retorno={retorno} enviando={enviando || parcial.isPending} />

        {!reconf && estado && !estado.fechada && !fechando && (
          <div className="acoes">
            {confirmarParcial ? (
              <div className="confirmar">
                <span>
                  Liberar a {estado.caixa?.codigo} ({estado.caixa?.pecas} pç) para a expedição? A OP continua
                  aberta.
                </span>
                <button
                  type="button"
                  className="botao-primario"
                  disabled={parcial.isPending}
                  onClick={liberarCaixa}
                >
                  Liberar caixa
                </button>
                <button type="button" className="botao-secundario" onClick={() => setConfirmarParcial(false)}>
                  Voltar
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className="botao-secundario"
                  disabled={!estado.caixa || estado.caixa.pecas === 0}
                  onClick={() => setConfirmarParcial(true)}
                >
                  Apontamento parcial
                </button>
                <button
                  type="button"
                  className="botao-secundario perigo"
                  onClick={() => {
                    limpar();
                    setFechando(true);
                  }}
                >
                  Fechar OP
                </button>
                <button
                  type="button"
                  className="botao-secundario"
                  onClick={() => {
                    setEstado(null);
                    limpar();
                  }}
                >
                  Trocar OP
                </button>
              </>
            )}
          </div>
        )}

        {estado && fechando && (
          <FecharComFalta
            estado={estado}
            estacao={estacao}
            aoCancelar={() => setFechando(false)}
            aoFechar={(novo) => {
              setEstado(novo);
              setFechando(false);
              certo(`${novo.op.codigo} fechada`, `${novo.embaladas} de ${novo.total} peças`);
            }}
          />
        )}
      </main>
    </div>
  );
}

/** Fechar faltando peças: distribui o que falta pelos motivos (a soma tem que fechar). */
function FecharComFalta({
  estado,
  estacao,
  aoCancelar,
  aoFechar,
}: {
  estado: EstadoEmbalagem;
  estacao: number;
  aoCancelar: () => void;
  aoFechar: (novo: EstadoEmbalagem) => void;
}) {
  if (estado.conjunto)
    return <FecharConjunto estado={estado} estacao={estacao} aoCancelar={aoCancelar} aoFechar={aoFechar} />;
  return <FecharUmaOp estado={estado} estacao={estacao} aoCancelar={aoCancelar} aoFechar={aoFechar} />;
}

function FecharUmaOp({
  estado,
  estacao,
  aoCancelar,
  aoFechar,
}: {
  estado: EstadoEmbalagem;
  estacao: number;
  aoCancelar: () => void;
  aoFechar: (novo: EstadoEmbalagem) => void;
}) {
  const fechar = useFecharOp();
  const faltam = estado.total - estado.embaladas;
  return (
    <MotivosDaDiferenca
      titulo={`Fechar ${estado.op.codigo}`}
      texto={
        faltam === 0 ? (
          "Não falta nenhuma peça: a OP fecha sozinha ao bipar a última."
        ) : (
          <>
            Embaladas {estado.embaladas} de {estado.total}. Informe o motivo das <b>{faltam} peças</b> que
            faltam:
          </>
        )
      }
      faltam={faltam === 0 ? -1 : faltam}
      textoConfirmar="Fechar OP"
      processando={fechar.isPending}
      erro={fechar.error}
      aoCancelar={aoCancelar}
      aoConfirmar={(perdas, observacao) =>
        fechar.mutate({ op: estado.op.id, estacao, perdas, observacao }, { onSuccess: aoFechar })
      }
    />
  );
}

/** OP de conjunto: as OPs irmãs (abertas na embalagem?) e as peças que estão sobrando sem par. */
function ConjuntoDaOp({ conjunto }: { conjunto: NonNullable<EstadoEmbalagem["conjunto"]> }) {
  return (
    <div className="conjunto">
      <p>
        <strong>Conjunto {conjunto.codigo}:</strong>{" "}
        {conjunto.ops.map((o, i) => (
          <span key={o.id} className={o.na_embalagem ? "aberta" : "fora"}>
            {i > 0 && " + "}
            {o.posicao_rotulo.toLowerCase()} {o.codigo}
            {o.na_embalagem ? "" : " (bipe a OP)"}
          </span>
        ))}
      </p>
      {conjunto.sem_par.length > 0 && (
        <p className="sem-par">
          Sobrando:{" "}
          {conjunto.sem_par
            .map((s) => `${s.sobra} ${s.sku || s.produto} (${s.posicao_rotulo.toLowerCase()})`)
            .join(" · ")}
        </p>
      )}
    </div>
  );
}

/**
 * Fechar o conjunto faltando peças: fecha as OPs irmãs juntas. Um passo por OP que tem peças sobrando: os
 * motivos dela (defeito, falta, sem par, outro) somam o que falta nela.
 */
function FecharConjunto({
  estado,
  estacao,
  aoCancelar,
  aoFechar,
}: {
  estado: EstadoEmbalagem;
  estacao: number;
  aoCancelar: () => void;
  aoFechar: (novo: EstadoEmbalagem) => void;
}) {
  const fechar = useFecharOp();
  const conjunto = estado.conjunto!;
  const comFalta = conjunto.ops.filter((o) => o.faltam > 0);
  const [passo, setPasso] = useState(0);
  const [motivos, setMotivos] = useState<Record<number, Record<string, number>>>({});

  if (comFalta.length === 0)
    return (
      <MotivosDaDiferenca
        titulo={`Fechar o conjunto ${conjunto.codigo}`}
        texto="Não falta nenhuma peça: as OPs fecham sozinhas ao bipar o último conjunto."
        faltam={-1}
        textoConfirmar="Fechar"
        processando={false}
        erro={null}
        aoCancelar={aoCancelar}
        aoConfirmar={aoCancelar}
      />
    );

  const op = comFalta[passo];
  const ultimo = passo === comFalta.length - 1;
  const sobrando = conjunto.sem_par.filter((s) => s.op === op.codigo);
  return (
    <MotivosDaDiferenca
      key={op.id}
      titulo={`Fechar o conjunto ${conjunto.codigo} · ${op.codigo} (${passo + 1}/${comFalta.length})`}
      texto={
        <>
          {op.posicao_rotulo} {op.codigo}: <b>{op.faltam} peças</b> não viraram conjunto
          {sobrando.length > 0 && ` (${sobrando.map((s) => `${s.sobra} ${s.sku || s.produto}`).join(", ")})`}.
          Peça que sobrou porque faltou a outra parte é <b>Sem par</b>. As duas OPs fecham juntas.
        </>
      }
      faltam={op.faltam}
      semPar
      textoConfirmar={ultimo ? "Fechar as OPs" : "Próxima OP"}
      processando={fechar.isPending}
      erro={fechar.error}
      aoCancelar={() => (passo > 0 ? setPasso(passo - 1) : aoCancelar())}
      aoConfirmar={(perdas, observacao) => {
        const todos = { ...motivos, [op.id]: perdas };
        setMotivos(todos);
        if (!ultimo) return setPasso(passo + 1);
        const { [estado.op.id]: daSessao = {}, ...irmas } = todos;
        fechar.mutate(
          { op: estado.op.id, estacao, perdas: daSessao, perdas_irmas: irmas, observacao },
          { onSuccess: aoFechar },
        );
      }}
    />
  );
}

/** Caixa devolvida pela expedição: bipa de novo o que está nela; a diferença vira perda (motivos). */
function Reconferencia({
  reconf,
  estacao,
  aoSair,
  aoConcluir,
}: {
  reconf: EstadoReconferencia;
  estacao: number;
  aoSair: () => void;
  aoConcluir: (final: EstadoReconferencia) => void;
}) {
  const concluir = useConcluirReconferencia();
  const [concluindo, setConcluindo] = useState(false);
  const faltam = reconf.esperadas - reconf.reconferidas;
  const enviar = (perdas: Record<string, number>, observacao: string) =>
    concluir.mutate({ caixa: reconf.id, estacao, perdas, observacao }, { onSuccess: aoConcluir });

  return (
    <>
      <section className="cartao op reconferencia">
        <div className="titulo">
          <strong>Reconferir {reconf.caixa}</strong>
          <span className="progresso-texto">
            {reconf.reconferidas}/{reconf.esperadas} pç
          </span>
        </div>
        <p className="descricao">
          {reconf.op} · {reconf.referencia} · {reconf.descricao}
        </p>
        <p className="aviso-devolvida">
          A expedição devolveu esta caixa. Bipe o EAN de cada peça que está dentro dela.
        </p>
        <ul className="itens">
          {reconf.itens.map((item) => (
            <li key={item.item} className={item.reconferida >= item.esperada ? "completo" : ""}>
              <span>{item.sku || item.produto}</span>
              <b>
                {item.reconferida}/{item.esperada}
              </b>
            </li>
          ))}
        </ul>
      </section>
      {concluindo ? (
        <MotivosDaDiferenca
          titulo={`Concluir ${reconf.caixa}`}
          texto={
            <>
              Achou {reconf.reconferidas} de {reconf.esperadas}. Informe o motivo das <b>{faltam} peças</b>{" "}
              que faltam (viram perda da {reconf.op}):
            </>
          }
          faltam={faltam}
          textoConfirmar="Concluir e devolver à expedição"
          processando={concluir.isPending}
          erro={concluir.error}
          aoCancelar={() => setConcluindo(false)}
          aoConfirmar={enviar}
        />
      ) : (
        <div className="acoes">
          <button
            type="button"
            className="botao-primario"
            disabled={concluir.isPending}
            onClick={() => (faltam === 0 ? enviar({}, "") : setConcluindo(true))}
          >
            {faltam === 0 ? "Confere: liberar para a expedição" : "Concluir reconferência"}
          </button>
          <button type="button" className="botao-secundario" onClick={aoSair}>
            Sair
          </button>
        </div>
      )}
    </>
  );
}
