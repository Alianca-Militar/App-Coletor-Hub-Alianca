import { Camera as IconeCamera, Keyboard, ScanLine } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { Camera } from "./camera";
import { cameraDisponivel, campoDeDigitacao, limparCodigo, type OrigemLeitura } from "./codigo";

import "./leitor.css";

interface PropsLeitor {
  /** Chamado a cada código lido (já limpo e em maiúsculas). */
  aoLer: (codigo: string, origem: OrigemLeitura) => void;
  /** false enquanto outra coisa precisa do teclado (ex.: uma janela aberta): o leitor não puxa o foco. */
  ativo?: boolean;
  /** Texto de ajuda acima do campo, ex.: "Bipe a OP". */
  instrucao?: string;
}

/**
 * Campo de leitura do coletor. O leitor USB/Bluetooth e o scanner do coletor funcionam como teclado:
 * digitam o código e mandam Enter (ou Tab). O campo fica sempre em foco e o teclado virtual não abre;
 * "Digitar" libera o teclado para digitar o código à mão. A câmera é a alternativa sem leitor.
 */
export function Leitor({ aoLer, ativo = true, instrucao = "Bipe o código" }: PropsLeitor) {
  const campo = useRef<HTMLInputElement>(null);
  const [valor, setValor] = useState("");
  const [digitando, setDigitando] = useState(false);
  const [emFoco, setEmFoco] = useState(false);
  const [comCamera, setComCamera] = useState(false);
  const aoLerRef = useRef(aoLer);
  useEffect(() => {
    aoLerRef.current = aoLer;
  });

  const puxarFoco = ativo && !comCamera;

  function entregar(bruto: string, origem: OrigemLeitura) {
    const codigo = limparCodigo(bruto);
    if (codigo) aoLerRef.current(codigo, origem);
  }

  // Foco ao abrir, ao voltar para o app e sempre que ele sai para algo que não é um campo.
  useEffect(() => {
    if (!puxarFoco) return;
    const focar = () => {
      if (!campoDeDigitacao(document.activeElement)) campo.current?.focus({ preventScroll: true });
    };
    focar();
    const aoVoltar = () => document.visibilityState === "visible" && focar();
    const aoSairFoco = () => setTimeout(focar, 0);
    document.addEventListener("visibilitychange", aoVoltar);
    document.addEventListener("focusout", aoSairFoco);
    document.addEventListener("pointerup", aoSairFoco);
    return () => {
      document.removeEventListener("visibilitychange", aoVoltar);
      document.removeEventListener("focusout", aoSairFoco);
      document.removeEventListener("pointerup", aoSairFoco);
    };
  }, [puxarFoco]);

  // Rede de segurança: se uma leitura chega sem o campo em foco (ex.: logo após um toque num botão),
  // os caracteres são juntados aqui em vez de se perderem.
  useEffect(() => {
    if (!puxarFoco) return;
    let buffer = "";
    const aoTeclar = (evento: globalThis.KeyboardEvent) => {
      if (campoDeDigitacao(document.activeElement) || evento.ctrlKey || evento.altKey || evento.metaKey)
        return;
      if (evento.key === "Enter" || evento.key === "Tab") {
        if (buffer) {
          evento.preventDefault();
          const codigo = limparCodigo(buffer);
          buffer = "";
          if (codigo) aoLerRef.current(codigo, "leitor");
        }
      } else if (evento.key.length === 1) {
        evento.preventDefault();
        buffer += evento.key;
      }
      campo.current?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [puxarFoco]);

  function aoTeclarNoCampo(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key !== "Enter" && evento.key !== "Tab") return;
    evento.preventDefault();
    entregar(valor, digitando ? "digitado" : "leitor");
    setValor("");
  }

  function alternarDigitacao() {
    setDigitando((atual) => !atual);
    campo.current?.focus();
  }

  return (
    <div className={`leitor ${emFoco ? "pronto" : "sem-foco"}`}>
      <label htmlFor="leitor-codigo">
        <ScanLine size={20} />
        {emFoco ? instrucao : "Toque aqui para voltar a ler"}
      </label>
      <div className="linha">
        <input
          id="leitor-codigo"
          ref={campo}
          value={valor}
          // Sem teclado virtual: o código vem do leitor. "Digitar" troca para o teclado normal.
          inputMode={digitando ? "text" : "none"}
          enterKeyHint="go"
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          placeholder={digitando ? "Digite o código e toque em OK" : "Aguardando leitura…"}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={aoTeclarNoCampo}
          onFocus={() => setEmFoco(true)}
          onBlur={() => setEmFoco(false)}
        />
        {digitando && (
          <button
            className="botao botao-primario"
            disabled={!valor.trim()}
            onClick={() => {
              entregar(valor, "digitado");
              setValor("");
            }}
          >
            OK
          </button>
        )}
      </div>
      <div className="alternativas">
        <button className={`botao botao-secundario ${digitando ? "ligado" : ""}`} onClick={alternarDigitacao}>
          <Keyboard size={18} />
          {digitando ? "Usar o leitor" : "Digitar"}
        </button>
        {cameraDisponivel() && (
          <button className="botao botao-secundario" onClick={() => setComCamera(true)}>
            <IconeCamera size={18} />
            Câmera
          </button>
        )}
      </div>

      {comCamera && (
        <Camera aoLer={(codigo) => aoLerRef.current(codigo, "camera")} aoFechar={() => setComCamera(false)} />
      )}
    </div>
  );
}
