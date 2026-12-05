import { mensagemDeErro } from "@/shared";
import { Navigate, Outlet } from "react-router";

import { postoValido, usePostos } from "./posto/posto_api";
import { usePosto } from "./posto/use_posto";
import { useSessao } from "./use_sessao";

/** Só deixa passar quem está logado; os demais vão para o login. */
export function RotaProtegida() {
  const { usuario, carregando } = useSessao();

  if (carregando) return <div className="carregando-tela">Carregando…</div>;
  if (!usuario) return <Navigate to="/login" replace />;
  return <Outlet />;
}

/** Telas de bipagem: exigem setor e estação escolhidos e ainda válidos para o usuário. */
export function RotaComPosto() {
  const { posto } = usePosto();
  const { data: setores, error } = usePostos();

  if (!posto) return <Navigate to="/posto" replace />;
  if (error) {
    return (
      <div className="carregando-tela">
        <div className="alerta-erro" role="alert">
          {mensagemDeErro(error, "Não foi possível conferir o setor e a estação.")}
        </div>
      </div>
    );
  }
  if (!setores) return <div className="carregando-tela">Carregando…</div>;
  // Setor tirado do usuário ou estação desativada: escolhe de novo.
  if (!postoValido(posto, setores)) return <Navigate to="/posto" replace />;
  return <Outlet />;
}
