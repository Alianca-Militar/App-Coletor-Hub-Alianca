import { createBrowserRouter, Navigate } from "react-router";

import { Home } from "@/pages/home/home";

// Login, setor/estação e as telas de bipagem entram a partir do HA-43.
export const rotas = createBrowserRouter([
  { path: "/", element: <Home /> },
  { path: "*", element: <Navigate to="/" replace /> },
]);
