import { ErroApi } from "@/shared";
import { useState, type FormEvent } from "react";
import { Navigate } from "react-router";

import { useSessao } from "../use_sessao";

import "./login.css";

function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroApi) {
    if (erro.status === 401) return "Usuário ou senha inválidos.";
    if (erro.status === 429) return "Muitas tentativas. Aguarde um minuto e tente de novo.";
    return "Não foi possível entrar agora. Tente de novo em instantes.";
  }
  return "Sem conexão com o servidor.";
}

/** Mesmo login do sistema. Esqueceu a senha: o operador pede ao administrador (não há e-mail no coletor). */
export function Login() {
  const { usuario, entrar } = useSessao();
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to="/" replace />;

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setEnviando(true);
    try {
      await entrar(login.trim(), senha);
    } catch (e) {
      setErro(mensagemDeErro(e));
      setSenha("");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="pagina-login">
      <form className="cartao" onSubmit={enviar}>
        <div className="cabecalho">
          <img src="/icons/pwa-192.png" alt="" width={64} height={64} />
          <h1>Coletor GA</h1>
          <p>Entre com o seu usuário do HUB</p>
        </div>

        {erro && (
          <div className="alerta-erro" role="alert">
            {erro}
          </div>
        )}

        <div className="campo">
          <label htmlFor="login">Usuário ou e-mail</label>
          <input
            id="login"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoFocus
            required
            value={login}
            onChange={(e) => setLogin(e.target.value)}
          />
        </div>

        <div className="campo">
          <label htmlFor="senha">Senha</label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            required
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
          />
        </div>

        <button className="botao botao-primario" type="submit" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </button>
        <p className="ajuda">Esqueceu a senha? Fale com o administrador do sistema.</p>
      </form>
    </div>
  );
}
