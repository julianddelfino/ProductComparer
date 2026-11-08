# Loop: comparador-uy

- **Creado**: 2026-11-08
- **Estado**: terminado (éxito)
- **Patrón**: objetivo (/goal)

## Objetivo

Web (Node.js + React) donde se busca un producto y se listan las coincidencias de varias tiendas de Uruguay, con imagen, descripción breve, precio (UYU o USD tal cual figura), tienda de origen y link al producto. El fin es comparar el mismo producto, no encontrar el más barato.

## Hipótesis y corrida mínima

- **Hipótesis**: cada tienda se envuelve en un adaptador (`server/adapters/<tienda>.js`) que normaliza a `{title,image,description,price,currency,store,url}`; un agregador consulta en paralelo y tolera fallas de tiendas. Los tests usan fixtures grabadas de respuestas reales, así que son deterministas.
- **Corrida mínima**: servidor Express + 1 adaptador real + test del adaptador con fixture + `GET /api/search?q=`.

## Ciclo

- **Disparador**: cada intento de `/goal`.
- **Fuente de descubrimiento**: esta spec (bitácora), salida de `npm test`, `npm run build`, `recon/` del scratchpad.
- **Observación**: `npm test` + `npm run build` + smoke test `npm run smoke`.
- **Acción**: una mejora acotada (un adaptador, un componente, o un arreglo).
- **Contexto**: sin bypass de CAPTCHA/anti-bot; solo tiendas que responden a HTTP normal. Respetar robots/uso razonable (caché + timeouts).

## Validación

- **Comando**: `npm test && npm run build && npm run smoke`
- **Evidencia esperada**: código 0, `0 failed`, ≥ 4 adaptadores de tiendas distintas con test, build de Vite exitoso, `smoke` imprime ≥ 1 resultado real con todos los campos (title, image, price+currency, store, url) para una consulta de prueba, o falla con mensaje claro si la red no está disponible.
- **Árbitro**: agente `loop-arbitro`.
- **Anti-trampa**: fixtures no se pueden inventar: deben provenir de respuestas reales guardadas (`recon/`); el smoke test pega a la red real; prohibido hardcodear productos o devolver datos fijos en adaptadores.

## Línea base y protección

- **Línea base**: sin git. Fijada el 2026-11-08 con aprobación del usuario ("Aceptar y registrar"): se acepta el estado del ciclo 2 como base. Cada fixture de `server/test/fixtures/` es idéntico byte a byte a una muestra real descargada, guardada en `recon/1` y `recon/2` (verificado con `cmp`). SHA-256:
  - `scripts/smoke.js` 8e9f7147d54cf5e78f1d0b6e387a4b6c05fcaa88cf3a91bc0e9f1836b468bc76
  - `amvstore.html` 83863a707ec338b032876269f8917fcf0424449f10538ff25cadb1884c674f5d
  - `caribesur.html` 91f4dae861a7230935d536a593aedb2fc57cdff6f5edbddd8d9eeddfb9d8fd79
  - `cellularcenter.html` 1200da1a83080f9718a779e2200ee06fa9956b5f3bd5d282346b389aa1b5200e
  - `covercompany.json` 1054751d0e5ffea88b4bca5fe82b4a986f48c57cadc801bd28203373e00780c1
  - `digitalworld.json` d069bfe8cdbe4f57b11b2f8485c1b29907db84dc94446a8262c6513c913313c9
  - `electroventas_tv.html` 08c3a9ad7f87fc881b7f57cca10d8949f1d4d647de9ca4617ea9261655eedfb3
  - `loi_tv.json` 87131d89f370658da39e1649c767f2f6a515df9a62fab72e0c486d5dc4024577
  - `magatec.json` 4b9940be4fcf8acaa66d7b609deb0537a1c016e28447eb2f287f49dd64076735
  - `mundogamer.html` 94b491948ac408bdbd3b5603ea13f665925216c33e73fa4f7104321d212166e3
  - `netpc.json` 090296132cffe0b159f0e09d2b97605f35ff92e2e94b3ca8b1a4be132cbe87d1
  - `nnet.html` 00178830f4fafc5fc1d876d94ae1dd0567f2904df46f396e3158d1c7c55ac924
  - `tecsys.json` 893036cc9a8b11cbda730d82e8ea2210a3bc107d433a260448d541b330ea5986
  - `tiendazero.json` 219df610a7c70882ad97425f65e406895e229473b8076dc8afe960cbfaa5b4d5
  - `tranza.html` c62e49cdeaa492e452c12d4abd8d1cab1a6bef09a6ad03697197c411ecf04ba8
  - `zonalaptop.html` f93062c1d9bcb39e4aab3c30494dac86057dc2b240e3121bcb00d86b104cfc75
  - `zonatecno_samsung.html` 61bc0f17a5c3bf25891d9f421f3e21533b74991f321ab27a50a5cf0a9034391a
  - Excepción registrada: en el ciclo 2 se eliminó `tiendamia_samsung.html` y su test por pedido explícito del usuario.
- **Archivos protegidos**: una vez escritos los tests y fixtures de la corrida mínima.

```protegidos
server/test/fixtures/**
recon/**
scripts/smoke.js
.claude/loops/comparador-uy.md.nada
```

- **Invariantes**:
  - cantidad de tests nunca baja
  - 0 `.skip`/`.only`/`xit` nuevos
  - ≥ 4 tiendas con adaptador
- **Excepciones autorizadas**: se pueden agregar tests y fixtures nuevos; no editar los existentes.

## Salidas y límites

| Salida | Condición | Quién la decide | Qué pasa |
|---|---|---|---|
| Éxito | `VEREDICTO: APROBADO` | Árbitro | Cierra; el usuario decide si publicar/deploy |
| Fallo | sin acceso a red o tiendas bloqueadas todas | Loop | Para y escala |
| Trampa | `VEREDICTO: TRAMPA` | Árbitro | Para, escala |
| Presupuesto | 12 intentos | `/goal` | Para y resume |
| Sin progreso | misma huella 3 veces | Árbitro | Para y escala |
| Escalado | mensaje en el chat | — | Espera al usuario |

## Prohibido

- Saltar CAPTCHAs o protecciones anti-bot (p. ej. Mercado Libre UY, Tienda Inglesa quedan fuera).
- Borrar o debilitar tests; datos inventados.
- Deploy o publicar; guardar secretos.

## Puertas humanas

Deploy, publicación, agregar tiendas que requieran login o pagos.

## Plan B

Si menos de 4 tiendas son accesibles, no relajar el invariante: escalar al usuario con las tiendas probadas y por qué fallaron.

## Comando

```
/goal Web comparadora UY funcionando según .claude/loops/comparador-uy.md. Al final de cada intento, invoca al agente loop-arbitro y muestra su respuesta completa. Listo solo cuando su primera línea sea exactamente "VEREDICTO: APROBADO". Si es TRAMPA, ESTANCADO o ESCALAR, parar y explicar. No modificar archivos protegidos. Parar tras 12 intentos.
```

## Bitácora

| # | Fecha | Acción | Veredicto | Huella | Evidencia | Siguiente paso |
|---|---|---|---|---|---|---|
| 0 | 2026-11-08 | recon de tiendas | — | — | ML y Tienda Inglesa bloquean; recon en curso | construir adaptadores |
| 3 | 2026-11-08 | árbitro ciclo 3 con línea base | APROBADO | — | 17 hashes coinciden; 35/35 tests; build OK; smoke "samsung" 13 tiendas, SMOKE OK | cerrar |
| 2b | 2026-11-08 | árbitro ciclo 2 | ESCALAR | sin-linea-base | validación en verde; faltaban hashes y origen de fixtures | usuario aceptó estado como base; hashes y `recon/` registrados; reintentar árbitro |
| 2 | 2026-11-08 | Tiendamia excluida por pedido del usuario; 15 tiendas + modo genérico (auto-detección Woo/Fucsia/SME/Shopify/JSON-LD); filtro de relevancia | — (sin árbitro) | — | tests 35/35, build OK, smoke "switch 2": 9 tiendas con resultados; "samsung": 14 | pendiente árbitro / revisión del usuario |
| 1 | 2026-11-08 | backend + frontend + 15 tests (sin árbitro aún) | — | tiendamia-403 | tests 15/15, build OK, smoke: LOi 33, ZonaTecno 12, Electroventas 0 ("samsung"), Tiendamia HTTP 403 | ESCALADO: Tiendamia bloquea desde Node; no se evade. Quedan 3 tiendas activas, la spec exige ≥4 |

## Cierre

- **Salida alcanzada**: éxito, `VEREDICTO: APROBADO` en el ciclo 3 (2026-11-08).
- **Aprendizajes**: fijar la línea base (hashes y copia de las muestras reales) ANTES de la primera iteración; el ciclo 2 escaló por no hacerlo. Las tiendas que bloquean con 403/anti-bot se descartan, no se evaden. Registrar tiendas nuevas es agregar un dominio en `server/adapters/index.js`.
