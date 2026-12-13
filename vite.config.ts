import { fileURLToPath, URL } from "node:url";

import basicSsl from "@vitejs/plugin-basic-ssl";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// changeOrigin: o Django recebe o Host 127.0.0.1 mesmo quando o app é aberto pelo IP da rede (dev:celular).
const proxyApi = { "/api": { target: "http://127.0.0.1:8000", changeOrigin: true } };

// `npm run dev:celular` (modo "celular"): HTTPS com certificado de teste e aberto na rede, para usar a câmera no
// celular (o navegador só libera a câmera em HTTPS). Na 1ª vez o celular avisa que o certificado não é confiável.
export default defineConfig(({ mode }) => ({
  plugins: [
    ...(mode === "celular" ? [basicSsl()] : []),
    react(),
    VitePWA({
      // Versão nova não recarrega sozinha (o operador pode estar no meio de uma bipagem):
      // aparece um aviso e ele atualiza quando puder. Ver components/atualizacao.
      registerType: "prompt",
      includeAssets: ["favicon.svg", "icons/apple-touch-icon.png"],
      manifest: {
        name: "HUB Aliança — Coletor",
        short_name: "Coletor GA",
        description: "Bipagem de peças e processos da produção do Grupo Aliança.",
        lang: "pt-BR",
        start_url: "/",
        scope: "/",
        display: "fullscreen",
        display_override: ["fullscreen", "standalone"],
        background_color: "#0e1c36",
        theme_color: "#182a4a",
        icons: [
          { src: "icons/pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // Só a "casca" do app fica em cache; chamadas à API vão sempre para a rede.
        globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // 5173 é o front web; o coletor fica na 5174 (já liberada no CORS do backend).
  server: { port: 5174, strictPort: true, proxy: proxyApi, host: mode === "celular" },
  preview: { port: 5174, strictPort: true, proxy: proxyApi },
}));
