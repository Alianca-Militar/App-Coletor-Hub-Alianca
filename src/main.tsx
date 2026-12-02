import { ErroApi } from "@hub/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { Atualizacao } from "@/components/atualizacao/atualizacao";
import { rotas } from "@/rotas";

import "@hub/shared/estilos/tokens.css";
import "@/estilos/global.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (tentativas, erro) =>
        !(erro instanceof ErroApi && [400, 401, 403, 404].includes(erro.status)) && tentativas < 2,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={rotas} />
      <Atualizacao />
    </QueryClientProvider>
  </StrictMode>,
);
