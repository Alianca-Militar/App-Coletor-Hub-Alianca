import { Wifi, WifiOff } from "lucide-react";
import { useSyncExternalStore } from "react";

import "./home.css";

function assinarConexao(aviso: () => void) {
  window.addEventListener("online", aviso);
  window.addEventListener("offline", aviso);
  return () => {
    window.removeEventListener("online", aviso);
    window.removeEventListener("offline", aviso);
  };
}

/** Tela inicial provisória. Login e escolha de setor/estação entram no HA-43. */
export function Home() {
  const online = useSyncExternalStore(assinarConexao, () => navigator.onLine);

  return (
    <div className="pagina-home">
      <div className="marca">
        <img src="/icons/pwa-192.png" alt="" width={72} height={72} />
        <h1>Coletor GA</h1>
        <p>Bipagem de peças e processos</p>
      </div>

      <div className={`cartao conexao ${online ? "online" : "offline"}`}>
        {online ? <Wifi size={22} /> : <WifiOff size={22} />}
        {online ? "Conectado" : "Sem conexão"}
      </div>
    </div>
  );
}
