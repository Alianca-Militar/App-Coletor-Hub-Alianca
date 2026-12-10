import { LogOut, MapPin, ScanBarcode, ScanLine, Wifi, WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Link, useNavigate } from "react-router";

import { usePostos } from "@/auth/posto/posto_api";
import { usePosto } from "@/auth/posto/use_posto";
import { useSessao } from "@/auth/use_sessao";

import { FUNCOES_DO_SETOR } from "./funcoes";

import "./home.css";

function assinarConexao(aviso: () => void) {
  window.addEventListener("online", aviso);
  window.addEventListener("offline", aviso);
  return () => {
    window.removeEventListener("online", aviso);
    window.removeEventListener("offline", aviso);
  };
}

/** Tela inicial do posto: quem está bipando, onde, e as funções de bipagem do setor. */
export function Home() {
  const { usuario, sair } = useSessao();
  const { posto } = usePosto();
  const { data: setores } = usePostos();
  const navegar = useNavigate();
  const online = useSyncExternalStore(assinarConexao, () => navigator.onLine);

  // Só um setor com uma estação: não há para onde trocar.
  const funcoes = (posto && FUNCOES_DO_SETOR[posto.setor.codigo]) ?? [];
  const podeTrocar = !(setores?.length === 1 && setores[0].estacoes.length === 1);

  return (
    <div className="pagina-home">
      <header>
        <div className="posto">
          <strong>{posto?.setor.nome}</strong>
          <span>
            <MapPin size={14} />
            {posto?.estacao.nome}
          </span>
        </div>
        <span
          className={`conexao ${online ? "online" : "offline"}`}
          title={online ? "Conectado" : "Sem conexão"}
        >
          {online ? <Wifi size={20} /> : <WifiOff size={20} />}
        </span>
      </header>

      <main>
        <p className="operador">
          Operador: <strong>{usuario?.nome}</strong>
        </p>

        {funcoes.length > 0 ? (
          <nav className="funcoes">
            {funcoes.map((f) => (
              <Link key={f.caminho} to={f.caminho} className="cartao funcao">
                <f.icone size={32} />
                <span>
                  <strong>{f.rotulo}</strong>
                  <small>{f.descricao}</small>
                </span>
              </Link>
            ))}
          </nav>
        ) : (
          <div className="cartao sem-funcoes">
            <ScanLine size={36} />
            <p>Nenhuma função de bipagem disponível ainda para este setor.</p>
          </div>
        )}
      </main>

      <footer>
        <button className="botao botao-secundario" onClick={() => navegar("/testar-leitor")}>
          <ScanBarcode size={18} />
          Testar leitor
        </button>
        {podeTrocar && (
          <button className="botao botao-secundario" onClick={() => navegar("/posto")}>
            <MapPin size={18} />
            Trocar setor ou estação
          </button>
        )}
        <button className="botao botao-secundario" onClick={() => void sair()}>
          <LogOut size={18} />
          Sair
        </button>
      </footer>
    </div>
  );
}
