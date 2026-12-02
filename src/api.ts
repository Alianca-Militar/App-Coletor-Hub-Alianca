import { armazenamentoLocal, criarClienteApi } from "@hub/shared";

/** Evento disparado quando a sessão expira (o refresh falhou). */
export const EVENTO_SESSAO_EXPIRADA = "hub:sessao-expirada";

// Mesmo cliente do front web; tokens guardados à parte para não misturar as sessões.
export const api = criarClienteApi({
  baseUrl: import.meta.env.VITE_API_URL ?? "/api",
  armazenamento: armazenamentoLocal("hub.coletor.tokens"),
  aoExpirarSessao: () => window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA)),
});
