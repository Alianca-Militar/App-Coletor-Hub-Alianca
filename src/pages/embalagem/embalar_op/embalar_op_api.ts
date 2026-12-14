import { useMutation, useQuery } from "@tanstack/react-query";

import { ErroApi } from "@/shared";

import { api } from "@/api";

/** Espelha estado_da_op do backend (apps/producao/api/views_embalagem.py). */
export interface EstadoEmbalagem {
  op: {
    id: number;
    codigo: string;
    referencia: string;
    descricao: string;
    status: string;
    status_rotulo: string;
  };
  total: number;
  embaladas: number;
  fechada: boolean;
  itens: { id: number; produto: string; sku: string; ean: string; quantidade: number; embalada: number }[];
  /** Caixa recebendo as peças agora (null: bipar uma caixa). */
  caixa: { codigo: string; pecas: number } | null;
  /** Caixas já liberadas para a expedição. */
  caixas: { codigo: string; pecas: number; liberada_em: string }[];
  /**
   * OP de conjunto: as linhas de `itens` são os SKUs do conjunto (bipa o EAN do conjunto). Aqui: as OPs irmãs
   * (abertas na embalagem?), o que falta em cada uma e as peças sobrando sem par. null: OP comum.
   */
  conjunto: {
    codigo: string;
    ops: { id: number; codigo: string; posicao_rotulo: string; na_embalagem: boolean; faltam: number }[];
    sem_par: { op: string; posicao_rotulo: string; produto: string; sku: string; sobra: number }[];
  } | null;
  /** Só na resposta da peça. */
  peca?: { item: number; produto: string; sku: string };
  fechou?: boolean;
  /** Só na resposta do apontamento parcial. */
  liberada?: { codigo: string; pecas: number };
}

const BASE = "/producao/bipagens/embalagem";

function useAcao<T>(caminho: (dados: T) => string, corpo: (dados: T) => object) {
  return useMutation({
    mutationFn: (dados: T) => api.post<EstadoEmbalagem>(caminho(dados), corpo(dados)),
  });
}

type ComOp = { op: number; estacao: number };

/** Bipou o código da OP. Recusa = ErroApi 400 com {detail, motivo}. */
export const useAbrirOp = () =>
  useAcao(
    () => `${BASE}/op/`,
    (d: { codigo: string; estacao: number }) => d,
  );

export const useVincularCaixa = () =>
  useAcao(
    (d: ComOp & { codigo: string }) => `${BASE}/ops/${d.op}/caixa/`,
    ({ codigo, estacao }) => ({ codigo, estacao }),
  );

export const useEmbalarPeca = () =>
  useAcao(
    (d: ComOp & { codigo: string }) => `${BASE}/ops/${d.op}/peca/`,
    ({ codigo, estacao }) => ({ codigo, estacao }),
  );

export const useApontamentoParcial = () =>
  useAcao(
    (d: ComOp) => `${BASE}/ops/${d.op}/parcial/`,
    ({ estacao }) => ({ estacao }),
  );

export const useFecharOp = () =>
  useAcao(
    (
      d: ComOp & {
        perdas: Record<string, number>;
        observacao: string;
        /** Conjunto: os motivos de cada OP irmã ({op_id: motivos}). */
        perdas_irmas?: Record<number, Record<string, number>>;
      },
    ) => `${BASE}/ops/${d.op}/fechar/`,
    ({ estacao, perdas, observacao, perdas_irmas }) => ({ estacao, perdas, observacao, perdas_irmas }),
  );

export function useMotivos() {
  return useQuery({
    queryKey: ["embalagem", "motivos"],
    queryFn: ({ signal }) =>
      api.get<{ valor: string; rotulo: string }[]>(`${BASE}/motivos/`, { sinal: signal }),
    staleTime: Infinity,
  });
}

// ---------- Caixa devolvida pela expedição: reconferência ----------

/** Espelha estado_da_reconferencia do backend. */
export interface EstadoReconferencia {
  id: number;
  caixa: string;
  op: string;
  referencia: string;
  descricao: string;
  reconferindo: boolean;
  esperadas: number;
  reconferidas: number;
  itens: { item: number; produto: string; sku: string; ean: string; esperada: number; reconferida: number }[];
  /** Só na resposta do concluir: peças com que a caixa volta para a expedição. */
  pecas?: number;
}

export function useAbrirReconferencia() {
  return useMutation({
    mutationFn: (dados: { codigo: string; estacao: number }) =>
      api.post<EstadoReconferencia>(`${BASE}/reconferir/`, dados),
  });
}

export function useReconferirPeca() {
  return useMutation({
    mutationFn: ({ caixa, ...dados }: { caixa: number; codigo: string; estacao: number }) =>
      api.post<EstadoReconferencia>(`${BASE}/reconferir/${caixa}/peca/`, dados),
  });
}

export function useConcluirReconferencia() {
  return useMutation({
    mutationFn: ({
      caixa,
      ...dados
    }: {
      caixa: number;
      estacao: number;
      perdas: Record<string, number>;
      observacao: string;
    }) => api.post<EstadoReconferencia>(`${BASE}/reconferir/${caixa}/concluir/`, dados),
  });
}

/** Motivo da recusa (ex.: "caixa_devolvida"), quando o servidor recusou a bipagem. */
export function motivoDaRecusa(erro: unknown): string | null {
  if (erro instanceof ErroApi && erro.dados && typeof erro.dados === "object" && "motivo" in erro.dados) {
    return String((erro.dados as { motivo: unknown }).motivo);
  }
  return null;
}
