import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";

const CHAVE = ["pacotes", "abertos"] as const;

/** Setores que bipam pacotes da OP (iguais a servicos.ETAPAS_PACOTE no backend). */
export const SETORES_PACOTE = ["preparacao", "producao"];
/** Setores onde o pacote é encerrado bipando de novo (lista de abertos). */
export const SETORES_QUE_ENCERRAM = ["preparacao"];

/** Espelha o PassagemSerializer do backend (apps/producao/api/views_pacotes.py). */
export interface PacoteNaPreparacao {
  /** ID da passagem (o pacote aberto na preparação). */
  id: number;
  op: string;
  referencia: string;
  descricao: string;
  /** Código do pacote (0000010302), o mesmo do código de barras na folha da OP. */
  codigo: string;
  numero: number;
  total: number | null;
  produto: string;
  sku: string;
  quantidade: number;
  entrada_em: string;
  entrada_por: string | null;
  saida_em: string | null;
}

/** O setor da estação bipou o pacote: ele entra no setor. Recusa = ErroApi 400 com {detail, motivo}. */
export function useIniciarPacote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { codigo: string; estacao: number }) =>
      api.post<PacoteNaPreparacao>("/producao/bipagens/pacotes/iniciar/", dados),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Pacotes abertos no setor da estação (atualiza sozinho: outra estação pode iniciar ou encerrar). */
export function usePacotesAbertos(estacao: number) {
  return useQuery({
    queryKey: [...CHAVE, estacao],
    queryFn: ({ signal }) =>
      api.get<PacoteNaPreparacao[]>(`/producao/bipagens/pacotes/abertos/?estacao=${estacao}`, {
        sinal: signal,
      }),
    enabled: estacao > 0,
    refetchInterval: 15_000,
  });
}

/** Bipou de novo o pacote escolhido na lista: o pacote sai do setor. */
export function useEncerrarPacote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dados: { codigo: string; estacao: number; passagem: number }) =>
      api.post<PacoteNaPreparacao>("/producao/bipagens/pacotes/encerrar/", dados),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CHAVE }),
  });
}

/** Minutos desde `iso` → "8 min", "1h05". */
export function tempoDesde(iso: string, agora = Date.now()) {
  const minutos = Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60_000));
  if (minutos < 60) return `${minutos} min`;
  return `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, "0")}`;
}
