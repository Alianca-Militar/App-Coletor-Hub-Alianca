import { useMutation } from "@tanstack/react-query";

import { api } from "@/api";

/** Espelha estado_da_caixa do backend (apps/producao/api/views_expedicao.py). */
export interface CaixaRecebida {
  id: number;
  caixa: string;
  op: string;
  referencia: string;
  descricao: string;
  pecas: number;
  liberada_em: string;
  devolvida_em: string | null;
  /** A embalagem reconferiu a caixa depois de uma devolução. */
  reconferida_em: string | null;
  recebida_em: string | null;
  /** O que deveria estar na caixa: uma linha por SKU. */
  itens: LinhaCaixa[];
}

export interface LinhaCaixa {
  item: number;
  produto: string;
  descricao: string;
  sku: string;
  ean: string;
  quantidade: number;
}

const BASE = "/producao/bipagens/expedicao";

/** Bipou a caixa que chegou. Recusa = ErroApi 400 com {detail, motivo}. */
export function useAbrirCaixa() {
  return useMutation({
    mutationFn: (dados: { codigo: string; estacao: number }) =>
      api.post<CaixaRecebida>(`${BASE}/caixa/`, dados),
  });
}

/** 1 peça (EAN) para provar o SKU; devolve a linha do SKU provado. */
export function useProvarPeca() {
  return useMutation({
    mutationFn: ({ caixa, ...dados }: { caixa: number; codigo: string; estacao: number }) =>
      api.post<LinhaCaixa>(`${BASE}/caixas/${caixa}/provar/`, dados),
  });
}

/** A contagem não confere: a caixa volta para a embalagem (não entra no estoque). */
export function useDevolverCaixa() {
  return useMutation({
    mutationFn: ({ caixa, ...dados }: { caixa: number; estacao: number; observacao: string }) =>
      api.post<CaixaRecebida>(`${BASE}/caixas/${caixa}/devolver/`, dados),
  });
}

/** Todos os SKUs provados: entrada no estoque. */
export function useReceberCaixa() {
  return useMutation({
    mutationFn: ({ caixa, ...dados }: { caixa: number; estacao: number; eans: string[] }) =>
      api.post<CaixaRecebida>(`${BASE}/caixas/${caixa}/receber/`, dados),
  });
}
