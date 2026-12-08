# Atacadão de Suplemento: landing page interativa

Landing page de rolagem cinematográfica do **Atacadão de Suplemento** (Brasília, DF). Um pote 3D da marca atravessa a página inteira, preso à rolagem, em cenas longas.

**No ar:** https://atacadao-de-suplementos-landing-pag.vercel.app (publica sozinho a cada push na `main`, via Vercel).

Site estático (HTML, CSS e JS), sem etapa de build. Bibliotecas por CDN: Three.js 0.170, GSAP 3.12 e Lenis 1.1.

## Rodar localmente
```bash
python3 -m http.server 8765
# abra http://localhost:8765
```

## Roteiro das cenas
| Cena | Comprimento | Pote 3D | Interface |
|---|---|---|---|
| `#hero` | 1,2 tela | gira à direita | título, CTAs, cartão com +15 mil / 30% / 24h |
| `#preco` | 6 telas | inclina e centraliza | números entram em sequência |
| `#prateleira` | 9 telas | sai de cena | palavra gigante atravessa; moldura troca as 6 fotos |
| `#porque` | 9 telas | selo "até 30% off", conversa, rota no mapa | painel com 3 motivos |
| `#leve3` | 5 telas | vira 3 potes, o 3º com rótulo "GRÁTIS" | Queimão de Dezembro |
| `#categorias` | 6 telas | escondido | faixa horizontal com 6 categorias |
| `#objetivo` | 4,5 telas | rótulo mostra o objetivo digitado | chips + campo + WhatsApp |
| `#time`, `#lojas`, `#contato` | fluxo normal | — | Gama, 4 lojas, CTA e rodapé |

**Interações**
- Passar o mouse no pote abre a tampa e mostra a creatina; no celular, um toque abre.
- Quando a pessoa para de rolar no meio de uma cena, a página segue sozinha até a próxima cena completa (`STOPS_D` / `STOPS_M`).
- As transições de texto e de foto rodam por tempo, inteiras (`trig()`), e nunca ficam pela metade.

## Onde mexer
- **Textos e seções:** `index.html`
- **Cores e fontes:** tokens no topo de `css/style.css`
- **Trajetória do pote:** `KEYS` em `js/main.js` (`co: [x, y, rx, ry, rz, escala]`, versão desktop e celular)
- **Pontos de parada da rolagem:** `STOPS_D` e `STOPS_M` em `js/main.js`
- **Categorias e lojas:** arrays `CATS` e `STORES` em `js/main.js`
- **Pote, rótulo, tampa e pó:** `js/scene.js`

## Revisão (portão de qualidade)
Com o servidor local rodando:
```bash
python3 tools/revisar.py "hero:0,preco:.6,prateleira:.5,porque:.5,leve3:.6,categorias:.5,objetivo:.5,lojas:0"   # desktop, tablet, celular
python3 tools/vazio.py 390 844     # procura quadros vazios na rolagem
python3 tools/perf.py http://localhost:8765/ 390 844   # peso da página e fluidez da rolagem
python3 tools/touch.py && python3 tools/tapios.py     # toque no celular (deslizar e abrir o pote)
python3 tools/slow.py 390 664 wa                       # rolagem lenta no celular: cena por cena, sem pular
```

## Conteúdo
- Fotos, logo, lojas, WhatsApp e promoções vêm do Instagram [@atacadaodesuplemento](https://www.instagram.com/atacadaodesuplemento/).
- A conversa de WhatsApp da cena "Por que" e o mapa são ilustrativos.
- Horários e preços não aparecem: o site manda a pessoa confirmar pelo WhatsApp.
