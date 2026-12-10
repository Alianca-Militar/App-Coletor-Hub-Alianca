import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

const CHAVE = ["corte", "ocs-em-corte"] as const;

/** Espelha o OcEmCorteSerializer do backend (apps/producao/api/serializers.py). */
export interface OcEmCorte {
  id: number;
  codigo: string;
  referencia_codigo: string;
  referencia_descricao: string;
  iniciada_em: string | null;
  /** Só OC conferida (pacotes lançados no HUB) tem etiquetas para bipar. */
  conferida: boolean;
  etiquetas: number;
  bipadas: number;
}

export interface EtiquetaDaOc {
  id: number;
  codigo: string;
  produto: string;
  cor: string | null;
  tamanho: string | null;
  pacote: number;
  pacotes: number;
  pecas: number;
  parte: string;
  bipada_em: string | null;
}

export interface OcComEtiquetas extends OcEmCorte {
  status: string;
  status_rotulo: string;
  lista: EtiquetaDaOc[];
}

/** Resposta do BiparParteView do backend (apps/producao/api/views.py). */
export interface ParteBipada {
  codigo: string;
  oc: string;
  produto: string;
  pacote: number;
  pecas: number;
  parte: string;
  quantidade: number;
  /** Etiquetas da OC: total e quantas já foram bipadas (com esta). */
  total: number;
  bipadas: number;
  /** Era a última etiqueta: o corte da OC fechou. */
  fechou: boolean;
}

/** OCs em corte (atualiza sozinho: o HUB pode conferir uma OC enquanto a lista está aberta). */
export function useOcsEmCorte() {
  return useQuery({
    queryKey: CHAVE,
    queryFn: ({ signal }) => api.get<OcEmCorte[]>("/producao/bipagens/ocs-em-corte/", { sinal: signal }),
    refetchInterval: 15_000,
  });
}

export function useOcEmCorte(id: number) {
  return useQuery({
    queryKey: [...CHAVE, id],
    queryFn: ({ signal }) =>
      api.get<OcComEtiquetas>(`/producao/bipagens/ocs-em-corte/${id}/`, { sinal: signal }),
  });
}

/** O corte bipou a etiqueta de uma parte da OC aberta. Recusa = ErroApi 400 com {detail, motivo}. */
export function useBiparParte(oc: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { codigo: string; estacao: number }) =>
      api.post<ParteBipada>("/producao/bipagens/bipar-parte/", { ...dados, oc }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}
