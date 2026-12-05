import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";

export interface EstacaoDoPosto {
  id: number;
  nome: string;
  descricao: string;
}

/** Espelha o PostoSerializer do backend (apps/cadastros/api/serializers_estacoes.py). */
export interface SetorDoPosto {
  id: number;
  nome: string;
  /** Identificador fixo do setor (ex.: "corte"); define as funções de bipagem. */
  codigo: string;
  tipo: "producao" | "estoque";
  tipo_rotulo: string;
  estacoes: EstacaoDoPosto[];
}

/** Setor e estação onde o coletor está bipando. */
export interface Posto {
  setor: Pick<SetorDoPosto, "id" | "nome" | "codigo" | "tipo">;
  estacao: Pick<EstacaoDoPosto, "id" | "nome">;
}

/** Setores onde o usuário logado bipa, com as estações ativas de cada um. */
export function usePostos() {
  return useQuery({
    queryKey: ["postos"],
    queryFn: ({ signal }) => api.get<SetorDoPosto[]>("/cadastros/postos/", { sinal: signal }),
  });
}

export function montarPosto(setor: SetorDoPosto, estacao: EstacaoDoPosto): Posto {
  return {
    setor: { id: setor.id, nome: setor.nome, codigo: setor.codigo, tipo: setor.tipo },
    estacao: { id: estacao.id, nome: estacao.nome },
  };
}

/** O posto salvo ainda vale para este usuário (setor dele e estação ativa)? */
export function postoValido(posto: Posto, setores: SetorDoPosto[]): boolean {
  const setor = setores.find((s) => s.id === posto.setor.id);
  return !!setor?.estacoes.some((e) => e.id === posto.estacao.id);
}
