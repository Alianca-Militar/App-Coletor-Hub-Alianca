import { ArrowLeft, ChevronRight, Lock } from "lucide-react";
import { Link, Navigate } from "react-router";

import { usePosto } from "@/auth/posto/use_posto";

import { useOcsEmCorte } from "../bipar_partes/bipar_partes_api";

import "./ocs_em_corte.css";

/** Corte → Bipar partes: o operador escolhe a OC (das que estão em corte) antes de bipar as etiquetas. */
export function OcsEmCorte() {
  const { posto } = usePosto();
  const { data: ocs, isPending, error } = useOcsEmCorte();

  if (posto?.setor.codigo !== "corte") return <Navigate to="/" replace />;

  return (
    <div className="pagina-ocs-em-corte">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Bipar partes</h1>
      </header>

      <main>
        <p className="instrucao">Escolha a OC que você vai bipar.</p>

        {isPending && <p className="carregando-tela">Carregando…</p>}
        {error && (
          <div className="alerta-erro" role="alert">
            Não foi possível carregar as OCs. Confira a conexão.
          </div>
        )}
        {ocs?.length === 0 && (
          <div className="cartao vazio">
            <p>Nenhuma OC em corte agora.</p>
            <small>A OC aparece aqui depois que o risco é bipado em "Iniciar corte".</small>
          </div>
        )}

        <nav className="lista-ocs">
          {ocs?.map((oc) =>
            oc.conferida ? (
              <Link key={oc.id} to={`/corte/bipar-partes/${oc.id}`} className="cartao oc">
                <div>
                  <strong>{oc.codigo}</strong>
                  <span>
                    {oc.referencia_codigo} · {oc.referencia_descricao}
                  </span>
                  <small>
                    {oc.bipadas} de {oc.etiquetas} etiquetas bipadas
                  </small>
                </div>
                <ChevronRight size={28} />
              </Link>
            ) : (
              <div key={oc.id} className="cartao oc bloqueada" aria-disabled>
                <div>
                  <strong>{oc.codigo}</strong>
                  <span>
                    {oc.referencia_codigo} · {oc.referencia_descricao}
                  </span>
                  <small>Aguardando conferência dos pacotes no HUB</small>
                </div>
                <Lock size={24} />
              </div>
            ),
          )}
        </nav>
      </main>
    </div>
  );
}
