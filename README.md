# App-Coletor-Hub-Alianca

PWA dos coletores do **HUB Aliança**: web app instalável para os coletores Android e tablets do chão de
fábrica (bipagem de peças e processos). React + Vite + TypeScript, com as mesmas convenções do front web.

Faz parte de 3 repositórios:

| Repositório                                                               | O que é                      |
| ------------------------------------------------------------------------- | ---------------------------- |
| [novo-hub-backend](https://github.com/Alianca-Militar/novo-hub-backend)   | API, banco, worker e e-mails |
| [novo-hub-frontend](https://github.com/Alianca-Militar/novo-hub-frontend) | Sistema administrativo       |
| **App-Coletor-Hub-Alianca** (este)                                        | PWA dos coletores            |

## Rodar localmente

Pré-requisitos:

- **Node.js 22.22+** (LTS, nodejs.org). Confira com `node --version`.
- O **backend rodando** em `127.0.0.1:8000` (veja o README do `novo-hub-backend`). Em dev, o Vite
  repassa `/api/*` para ele.

```powershell
cd C:\projetos\hub-alianca-novo\app-coletor
npm install        # uma vez (e sempre que o package.json mudar)
npm run dev        # http://localhost:5174
```

Em `npm run dev` o service worker fica **desligado** (evita cache atrapalhando o desenvolvimento).
Para testar como PWA de verdade (instalar, tela cheia, aviso de atualização):

```powershell
npm run build
npm run preview    # http://localhost:5174 servindo o build de produção
```

No Chrome, o ícone de **instalar** aparece na barra de endereço; DevTools (F12) → Application mostra o
manifest e o service worker.

| Comando                           | O que faz                                                     |
| --------------------------------- | ------------------------------------------------------------- |
| `npm run dev`                     | servidor de desenvolvimento (sem service worker)              |
| `npm run build`                   | checa os tipos e gera o build com o service worker em `dist/` |
| `npm run preview`                 | serve o build de `dist/` (PWA completa)                       |
| `npm run lint` / `lint:fix`       | ESLint (e correção automática)                                |
| `npm run format` / `format:check` | Prettier (formatar / só conferir)                             |
| `npm run check`                   | tipos + lint + formatação (**rode antes de commitar**)        |

## Organização das pastas

```
src/
├── main.tsx, rotas.tsx, api.ts
├── estilos/global.css        fonte maior, botões de 48px (toque/luva)
├── shared/                   ⚠️ CÓPIA do código comum com o frontend (ver abaixo)
├── auth/                     login, sessão, rotas protegidas
│   └── posto/                escolha do setor e da estação (/posto)
├── components/
│   └── atualizacao/          aviso "Nova versão disponível → Atualizar"
└── pages/<modulo>/<pagina>/<pagina>.tsx + <pagina>.css
    └── home/
public/icons/                 ícones da PWA (192, 512 e maskable p/ Android)
```

Mesmos padrões do front web: `snake_case` nos arquivos, `.css` por página aninhado na classe raiz
(`.pagina-<nome>`), cores pelas variáveis de `src/shared/estilos/tokens.css`, imports com `@/`.

## Login, setor e estação

1. **Login** com o mesmo usuário do HUB (`/login`). Esqueceu a senha: o administrador manda o link pelo
   sistema web.
2. **Posto** (`/posto`): o operador escolhe o **setor** (só os marcados no cadastro dele, em
   Administração → Usuários → Coletor; administrador vê todos) e a **estação** (Cadastros → Estações).
   Se houver uma opção só, ela é escolhida sozinha. Dados: `GET /api/cadastros/postos/`.
3. O posto fica salvo **no aparelho** (`hub.coletor.posto`): o próximo operador já encontra a estação.
   Ao abrir, o app confere se o setor ainda é do usuário e se a estação continua ativa; se não, pede de novo.
4. A tela inicial mostra o setor, a estação e o operador. As funções de bipagem de cada setor entram nos
   próximos cards.

## `src/shared/` — código comum com o frontend

Cliente da API (token, renovação automática), tipos e variáveis de cor. **Existe uma cópia igual no
repositório do frontend.** Ao alterar algo aqui, replique lá (e vice-versa).

## Como a PWA funciona

- **Manifest:** "Coletor GA", **tela cheia** (`fullscreen`, com fallback para `standalone`).
- **Service worker (Workbox):** guarda só a "casca" do app (HTML/JS/CSS/ícones), então ele abre rápido
  mesmo com a rede oscilando. As chamadas `/api` **nunca** vêm do cache.
- **Atualização:** ao publicar uma versão nova, aparece "Nova versão disponível → Atualizar". O app **não
  recarrega sozinho**, para não interromper uma bipagem. Ele confere se há versão nova a cada 15 min.
- Tokens guardados à parte do front web (`hub.coletor.tokens`).
- Sem "puxar para atualizar" nem seleção de texto acidental.

## ⚠️ HTTPS nos aparelhos

Instalar a PWA e usar a câmera exigem **HTTPS**. Em `localhost` funciona sem HTTPS, mas um coletor
acessando pelo IP do PC (`http://192.168.x.x:5174`) **não** consegue instalar. Para testar no aparelho
real, e na VM (HA-12), precisamos de um domínio com certificado (ou um túnel HTTPS, como o Cloudflare
Tunnel, durante os testes).

### Testar no celular (câmera)

```
npm run dev:celular
```

Sobe o coletor em **HTTPS** (certificado de teste) e aberto na rede: no celular, abra
`https://<IP do PC>:5174`. Na primeira vez o navegador avisa que o certificado não é confiável:
toque em "Avançado" → "Continuar". Com isso a câmera fica liberada.

A leitura pela câmera usa o leitor nativo do navegador (Chrome do Android) e, sem ele (iPhone,
Firefox...), o da biblioteca `barcode-detector`, carregado só quando a câmera abre (precisa de internet
na primeira vez).
