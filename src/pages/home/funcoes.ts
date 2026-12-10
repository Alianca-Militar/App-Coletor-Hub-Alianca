import { Box, PackageCheck, PackageOpen, ScanBarcode, Scissors, Truck, type LucideIcon } from "lucide-react";

export interface Funcao {
  caminho: string;
  rotulo: string;
  descricao: string;
  icone: LucideIcon;
}

/** Funções de bipagem de cada setor (pelo código fixo do setor). Cada tela nova de bipagem entra aqui. */
export const FUNCOES_DO_SETOR: Record<string, Funcao[]> = {
  corte: [
    {
      caminho: "/corte/iniciar-oc",
      rotulo: "Iniciar corte",
      descricao: "Bipar o código da OC no risco",
      icone: Scissors,
    },
    {
      caminho: "/corte/bipar-partes",
      rotulo: "Bipar partes",
      descricao: "Bipar as etiquetas das partes até fechar a OC",
      icone: ScanBarcode,
    },
  ],
  preparacao: [
    {
      caminho: "/pacotes/iniciar",
      rotulo: "Iniciar pacote",
      descricao: "Bipar o pacote da folha da OP ao pegar",
      icone: PackageOpen,
    },
    {
      caminho: "/pacotes/encerrar",
      rotulo: "Encerrar pacote",
      descricao: "Escolher o pacote aberto e bipar de novo",
      icone: PackageCheck,
    },
  ],
  producao: [
    {
      caminho: "/pacotes/iniciar",
      rotulo: "Iniciar pacote",
      descricao: "Bipar o pacote da folha da OP ao pegar do Estoque 2",
      icone: PackageOpen,
    },
  ],
  embalagem: [
    {
      caminho: "/embalagem",
      rotulo: "Embalar OP",
      descricao: "Bipar a OP, a caixa e o EAN de cada peça",
      icone: Box,
    },
  ],
  expedicao: [
    {
      caminho: "/expedicao/receber",
      rotulo: "Receber mercadoria",
      descricao: "Bipar a caixa, conferir e dar entrada no estoque",
      icone: Truck,
    },
  ],
};
