import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import type { OrigemLeitura } from "@/components/leitor/codigo";
import { Leitor } from "@/components/leitor/leitor";
import { PainelRetorno } from "@/components/retorno/retorno";
import { useRetorno } from "@/components/retorno/use_retorno";

import "./testar_leitor.css";

interface Leitura {
  id: number;
  codigo: string;
  origem: OrigemLeitura;
  hora: string;
}

const ROTULO_ORIGEM: Record<OrigemLeitura, string> = {
  leitor: "Leitor",
  camera: "Câmera",
  digitado: "Digitado",
};

/** Confere se o leitor do aparelho está lendo certo (instalação do coletor). Não grava nada. */
export function TestarLeitor() {
  const [leituras, setLeituras] = useState<Leitura[]>([]);
  const { retorno, certo, errado } = useRetorno();

  function registrar(codigo: string, origem: OrigemLeitura) {
    const hora = new Date().toLocaleTimeString("pt-BR");
    certo("Leitura recebida", codigo);
    setLeituras((atuais) =>
      [{ id: Date.now() + Math.random(), codigo, origem, hora }, ...atuais].slice(0, 20),
    );
  }

  return (
    <div className="pagina-testar-leitor">
      <header>
        <Link to="/" className="voltar">
          <ArrowLeft size={20} />
          Voltar
        </Link>
        <h1>Testar leitor</h1>
      </header>

      <main>
        <p className="ajuda">
          Bipe qualquer código. Ele aparece na lista abaixo exatamente como o sistema vai receber. Nada é
          gravado.
        </p>

        <Leitor aoLer={registrar} instrucao="Bipe um código para testar" />

        <PainelRetorno retorno={retorno} />

        <button
          className="botao botao-secundario"
          onClick={() => errado("Exemplo de erro", "Assim aparece uma leitura recusada")}
        >
          Ouvir o som de erro
        </button>

        <ol className="leituras">
          {leituras.length === 0 && <li className="vazio">Nenhuma leitura ainda.</li>}
          {leituras.map((l) => (
            <li key={l.id} className="cartao">
              <strong>{l.codigo}</strong>
              <small>
                {ROTULO_ORIGEM[l.origem]} · {l.codigo.length} caracteres · {l.hora}
              </small>
            </li>
          ))}
        </ol>
      </main>
    </div>
  );
}
