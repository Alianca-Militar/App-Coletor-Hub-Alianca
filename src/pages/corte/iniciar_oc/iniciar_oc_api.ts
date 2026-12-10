import { useMutation } from "@tanstack/react-query";

import { api } from "@/api";

/** Parte do OrdemCorteDetalheSerializer do backend (apps/producao/api/serializers.py). */
export interface OcIniciada {
  id: number;
  codigo: string;
  referencia_codigo: string;
  referencia_descricao: string;
  status: string;
  status_rotulo: string;
  pecas: number;
  iniciada_em: string;
  itens: { id: number; cor: string | null; tamanho: string | null; quantidade: number }[];
}

/** O corte bipou o risco: a OC começa. Recusa = ErroApi 400 com {detail, motivo}. */
export function useIniciarOc() {
  return useMutation({
    mutationFn: (dados: { codigo: string; estacao: number }) =>
      api.post<OcIniciada>("/producao/bipagens/iniciar-oc/", dados),
  });
}
