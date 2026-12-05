import { ErroApi } from "@/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";

import { ProvedorPosto } from "@/auth/posto/posto";
import { ProvedorSessao } from "@/auth/sessao";
import { Atualizacao } from "@/components/atualizacao/atualizacao";
import { rotas } from "@/rotas";

import "@/shared/estilos/tokens.css";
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
      <ProvedorSessao>
        <ProvedorPosto>
          <RouterProvider router={rotas} />
        </ProvedorPosto>
      </ProvedorSessao>
      <Atualizacao />
    </QueryClientProvider>
  </StrictMode>,
);
