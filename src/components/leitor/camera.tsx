import { Flashlight, FlashlightOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { limparCodigo, motivoSemCamera } from "./codigo";

// Formatos usados na fábrica: EAN das peças, Code 128/39 das etiquetas (OP, caixa, pacote) e QR.
const FORMATOS = ["ean_13", "ean_8", "upc_a", "code_128", "code_39", "itf", "qr_code"];
// Intervalo entre tentativas de leitura (poupa a bateria).
const INTERVALO_MS = 200;
// A câmera continua lendo: o mesmo código só conta de novo depois de um tempo fora da frente dela.
const ESPERA_MESMO_CODIGO_MS = 2000;

interface Detector {
  detect(imagem: HTMLVideoElement): Promise<{ rawValue: string }[]>;
}

/**
 * Leitor de códigos: o nativo do navegador (Chrome do Android) quando lê os formatos da fábrica; senão o da
 * biblioteca barcode-detector (iPhone, Firefox...), carregada só quando a câmera abre.
 */
async function criarDetector(): Promise<Detector> {
  const Nativo = window.BarcodeDetector;
  if (Nativo) {
    const suportados = await Nativo.getSupportedFormats().catch(() => [] as string[]);
    if (suportados.includes("code_128") && suportados.includes("ean_13")) {
      return new Nativo({ formats: FORMATOS.filter((f) => suportados.includes(f)) });
    }
  }
  const { BarcodeDetector } = await import("barcode-detector/ponyfill");
  return new BarcodeDetector({ formats: FORMATOS as never });
}

/** Lanterna do celular (quando a câmera tem). */
function lanternaDe(fluxo: MediaStream) {
  const trilha = fluxo.getVideoTracks()[0];
  const capacidades = trilha?.getCapabilities?.() as MediaTrackCapabilities & { torch?: boolean };
  if (!trilha || !capacidades?.torch) return null;
  return (ligada: boolean) =>
    trilha.applyConstraints({ advanced: [{ torch: ligada } as MediaTrackConstraintSet] }).catch(() => {});
}

/** Câmera traseira lendo códigos sem parar, até fechar. Alternativa quando não há leitor. */
export function Camera({ aoLer, aoFechar }: { aoLer: (codigo: string) => void; aoFechar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [erro, setErro] = useState<string | null>(() => motivoSemCamera());
  const [lido, setLido] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [lanterna, setLanterna] = useState<((ligada: boolean) => void) | null>(null);
  const [lanternaLigada, setLanternaLigada] = useState(false);
  // aoLer muda a cada render do pai; a câmera não deve reiniciar por isso.
  const aoLerRef = useRef(aoLer);
  useEffect(() => {
    aoLerRef.current = aoLer;
  });

  useEffect(() => {
    if (motivoSemCamera()) return;
    let parado = false;
    let fluxo: MediaStream | null = null;
    let espera = 0;
    let ultimo = { codigo: "", em: 0 };

    async function iniciar() {
      let detector: Detector;
      try {
        detector = await criarDetector();
      } catch {
        setErro("Não foi possível carregar o leitor de códigos. Confira a conexão e tente de novo.");
        return;
      }
      try {
        fluxo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        setErro("Não foi possível abrir a câmera. Confira se o navegador tem permissão para usá-la.");
        return;
      }
      if (parado || !video.current) {
        fluxo.getTracks().forEach((t) => t.stop());
        return;
      }
      video.current.srcObject = fluxo;
      await video.current.play().catch(() => {});
      const ligar = lanternaDe(fluxo);
      if (ligar) setLanterna(() => ligar);
      setCarregando(false);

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
      {!erro && <div className="mira" aria-hidden />}
      <div className="rodape-camera">
        {erro ? (
          <span className="erro">{erro}</span>
        ) : (
          <span>
            {carregando
              ? "Abrindo a câmera…"
              : lido
                ? `Lido: ${lido}`
                : "Aponte a câmera para o código de barras"}
          </span>
        )}
        <div className="botoes-camera">
          {lanterna && (
            <button
              className="botao botao-secundario"
              aria-pressed={lanternaLigada}
              onClick={() => {
                lanterna(!lanternaLigada);
                setLanternaLigada(!lanternaLigada);
              }}
            >
              {lanternaLigada ? <FlashlightOff size={20} /> : <Flashlight size={20} />}
              Luz
            </button>
          )}
          <button className="botao botao-destaque" onClick={aoFechar}>
            <X size={20} />
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
