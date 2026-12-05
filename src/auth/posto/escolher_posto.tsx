import { mensagemDeErro } from "@/shared";
import { ArrowLeft, LogOut, MapPin, ScanLine } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { useSessao } from "../use_sessao";

import { montarPosto, usePostos, type EstacaoDoPosto, type SetorDoPosto } from "./posto_api";
import { usePosto } from "./use_posto";

import "./escolher_posto.css";

/**
 * Depois do login: o operador escolhe o setor (entre os marcados no cadastro dele) e a estação.
 * Se só há uma opção, ela é escolhida sozinha.
 */
export function EscolherPosto() {
  const { usuario, sair } = useSessao();
  const { posto, escolher } = usePosto();
  const navegar = useNavigate();
  const { data: setores, isPending, error } = usePostos();
  const [setorId, setSetorId] = useState<number | null>(null);

  const unicoSetor = setores?.length === 1 ? setores[0] : null;
  const setor = setores?.find((s) => s.id === setorId) ?? unicoSetor;

  function confirmar(s: SetorDoPosto, estacao: EstacaoDoPosto) {
    escolher(montarPosto(s, estacao));
    navegar("/", { replace: true });
  }

  // Um setor só com uma estação só: não há o que escolher.
  useEffect(() => {
    if (unicoSetor?.estacoes.length === 1) {
      escolher(montarPosto(unicoSetor, unicoSetor.estacoes[0]));
      navegar("/", { replace: true });
    }
  }, [unicoSetor, escolher, navegar]);

  function tocarSetor(s: SetorDoPosto) {
    if (s.estacoes.length === 1) confirmar(s, s.estacoes[0]);
    else setSetorId(s.id);
  }

  return (
    <div className="pagina-posto">
      <header>
        <div>
          <span className="ola">Olá,</span>
          <strong>{usuario?.nome}</strong>
        </div>
        <button className="botao botao-secundario" onClick={() => void sair()}>
          <LogOut size={18} />
          Sair
        </button>
      </header>

      <main>
        {isPending && <p className="vazio">Carregando…</p>}
        {error && (
          <div className="alerta-erro" role="alert">
            {mensagemDeErro(error, "Não foi possível carregar os setores.")}
          </div>
        )}

        {setores?.length === 0 && (
          <div className="cartao aviso">
            <MapPin size={32} />
            <p>
              <strong>Você ainda não tem setor para bipar.</strong>
              Peça ao administrador para marcar o seu setor no seu cadastro de usuário.
            </p>
          </div>
        )}

        {setores && setores.length > 0 && !setor && (
          <>
            <h1>Em qual setor você está?</h1>
            <div className="opcoes">
              {setores.map((s) => (
                <button
                  key={s.id}
                  className={`opcao ${posto?.setor.id === s.id ? "atual" : ""}`}
                  onClick={() => tocarSetor(s)}
                >
                  <span className="nome">{s.nome}</span>
                  <small>
                    {s.estacoes.length === 0
                      ? "Sem estação cadastrada"
                      : s.estacoes.length === 1
                        ? s.estacoes[0].nome
                        : `${s.estacoes.length} estações`}
                  </small>
                </button>
              ))}
            </div>
          </>
        )}

        {setor && (
          <>
            {!unicoSetor && (
              <button className="voltar" onClick={() => setSetorId(null)}>
                <ArrowLeft size={18} />
                Trocar setor
              </button>
            )}
            <h1>
              {setor.nome}: <span>qual estação?</span>
            </h1>
            {setor.estacoes.length === 0 ? (
              <div className="cartao aviso">
                <ScanLine size={32} />
                <p>
                  <strong>Nenhuma estação ativa neste setor.</strong>
                  Peça ao administrador para cadastrar a estação em Cadastros → Estações.
                </p>
              </div>
            ) : (
              <div className="opcoes">
                {setor.estacoes.map((e) => (
                  <button
                    key={e.id}
                    className={`opcao ${posto?.estacao.id === e.id ? "atual" : ""}`}
                    onClick={() => confirmar(setor, e)}
                  >
                    <span className="nome">{e.nome}</span>
                    {e.descricao && <small>{e.descricao}</small>}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
