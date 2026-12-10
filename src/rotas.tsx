import { createBrowserRouter, Navigate } from "react-router";

import { Login } from "@/auth/login/login";
import { EscolherPosto } from "@/auth/posto/escolher_posto";
import { RotaComPosto, RotaProtegida } from "@/auth/rotas_protegidas";
import { BiparPartes } from "@/pages/corte/bipar_partes/bipar_partes";
import { IniciarOc } from "@/pages/corte/iniciar_oc/iniciar_oc";
import { OcsEmCorte } from "@/pages/corte/ocs_em_corte/ocs_em_corte";
import { EmbalarOp } from "@/pages/embalagem/embalar_op/embalar_op";
import { ReceberMercadoria } from "@/pages/expedicao/receber_mercadoria/receber_mercadoria";
import { EncerrarPacote } from "@/pages/pacotes/encerrar_pacote/encerrar_pacote";
import { IniciarPacote } from "@/pages/pacotes/iniciar_pacote/iniciar_pacote";
import { Home } from "@/pages/home/home";
import { TestarLeitor } from "@/pages/testar_leitor/testar_leitor";

// Login → escolha do setor e da estação (/posto) → telas de bipagem do setor.
export const rotas = createBrowserRouter([
  { path: "/login", element: <Login /> },
  {
    element: <RotaProtegida />,
    children: [
      { path: "/posto", element: <EscolherPosto /> },
      {
        element: <RotaComPosto />,
        children: [
          { path: "/", element: <Home /> },
          { path: "/testar-leitor", element: <TestarLeitor /> },
          { path: "/corte/iniciar-oc", element: <IniciarOc /> },
          { path: "/corte/bipar-partes", element: <OcsEmCorte /> },
          { path: "/corte/bipar-partes/:id", element: <BiparPartes /> },
          { path: "/pacotes/iniciar", element: <IniciarPacote /> },
          { path: "/pacotes/encerrar", element: <EncerrarPacote /> },
          { path: "/embalagem", element: <EmbalarOp /> },
          { path: "/expedicao/receber", element: <ReceberMercadoria /> },
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
