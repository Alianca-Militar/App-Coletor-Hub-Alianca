import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { limparCodigo } from "./codigo";

// Formatos usados na fábrica: EAN das peças, Code 128/39 das etiquetas (OP, caixa) e QR.
const FORMATOS = ["ean_13", "ean_8", "upc_a", "code_128", "code_39", "itf", "qr_code"];
// Intervalo entre tentativas de leitura (poupa a bateria do coletor).
const INTERVALO_MS = 200;
// A câmera continua lendo: o mesmo código só conta de novo depois de um tempo fora da frente dela.
const ESPERA_MESMO_CODIGO_MS = 2000;

/** Câmera traseira lendo códigos sem parar, até fechar. Alternativa quando não há leitor. */
export function Camera({ aoLer, aoFechar }: { aoLer: (codigo: string) => void; aoFechar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [lido, setLido] = useState<string | null>(null);
  // aoLer muda a cada render do pai; a câmera não deve reiniciar por isso.
  const aoLerRef = useRef(aoLer);
  useEffect(() => {
    aoLerRef.current = aoLer;
  });

  useEffect(() => {
    let parado = false;
    let fluxo: MediaStream | null = null;
    let espera = 0;
    let ultimo = { codigo: "", em: 0 };

    async function iniciar() {
      const Detector = window.BarcodeDetector;
      if (!Detector) {
        setErro("Este aparelho não lê códigos pela câmera.");
        return;
      }
      const suportados = await Detector.getSupportedFormats();
      const detector = new Detector({ formats: FORMATOS.filter((f) => suportados.includes(f)) });
      try {
        fluxo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        setErro("Não foi possível abrir a câmera. Confira se o app tem permissão para usá-la.");
        return;
      }
      if (parado || !video.current) {
        fluxo.getTracks().forEach((t) => t.stop());
        return;
      }
      video.current.srcObject = fluxo;
      await video.current.play().catch(() => {});

      const ler = async () => {
        if (parado || !video.current) return;
        if (video.current.readyState >= 2) {
          const achados = await detector.detect(video.current).catch(() => []);
          const codigo = achados.length ? limparCodigo(achados[0].rawValue) : "";
          const agora = Date.now();
          if (codigo && (codigo !== ultimo.codigo || agora - ultimo.em > ESPERA_MESMO_CODIGO_MS)) {
            aoLerRef.current(codigo);
            setLido(codigo);
          }
          if (codigo) ultimo = { codigo, em: agora };
        }
        espera = window.setTimeout(() => void ler(), INTERVALO_MS);
      };
      void ler();
    }

    void iniciar();
    return () => {
      parado = true;
      clearTimeout(espera);
      fluxo?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="leitor-camera" role="dialog" aria-label="Ler pela câmera">
      <video ref={video} muted playsInline />
      <div className="mira" aria-hidden />
      <div className="rodape-camera">
        {erro ? (
          <span className="erro">{erro}</span>
        ) : (
          <span>{lido ? `Lido: ${lido}` : "Aponte a câmera para o código de barras"}</span>
        )}
        <button className="botao botao-destaque" onClick={aoFechar}>
          <X size={20} />
          Fechar
        </button>
      </div>
    </div>
  );
}
