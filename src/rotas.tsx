import { createBrowserRouter, Navigate } from "react-router";

import { Login } from "@/auth/login/login";
import { EscolherPosto } from "@/auth/posto/escolher_posto";
import { RotaComPosto, RotaProtegida } from "@/auth/rotas_protegidas";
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
        ],
      },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
]);
