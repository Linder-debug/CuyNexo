# CuyNexo · Expediente de verificación P1

Fecha de referencia: 1 de diciembre de 2026.
Zona horaria: America/Lima.

## 1. Base de trabajo

Repositorio: Linder-debug/CuyNexo.

Rama: dev/varial-horizon-testnet.

Base de las verificaciones independientes:
commit 7fe8f61 más los cambios locales
P1-A, P1-B y P1-B.1.

Versión de Node.js: 22.23.5.

Los cambios de P1 quedaron registrados en e7fec66
(tres commits sobre 7fe8f61). El commit 8ca734f
incorpora la corrección posterior del README.

PR #6 abierto, sin fusionar.

## 2. Resultados reproducidos

Según las salidas comunicadas por el operador
de verificación independiente:

| Comprobación | Resultado |
|---|---|
| Pruebas anteriores | 72 aprobadas |
| Pruebas nuevas P1-A | 3 aprobadas |
| Total npm test | 75 aprobadas, 0 fallos |
| Sintaxis de guiones | Correcta |
| git diff --check | Correcto |
| Chromium escritorio | Correcto |
| Chromium móvil a 390 px | Correcto |
| Resultado pendiente | Correcto en simulación |
| Recuperación por hash | Correcta en simulación |
| Resultado fallido | Correcto en simulación |
| Indicadores de transporte | Correctos |
| Inicializaciones de Horizon en prueba pasiva | 0 |

No se añadieron dependencias al proyecto.

## 3. Trazabilidad de requisitos

| ID | Evidencia | Estado |
|---|---|---|
| R-P1.1 | Prueba HTTP de rechazo y recorrido Chromium | Verificado en simulación |
| R-P1.2 | Pruebas HTTP de respuesta perdida y fallo confirmado; recorrido Chromium | Verificado en simulación |
| R-P1.2 testnet | Recuperación desde la interfaz con Varial real | NO VERIFICADO |
| R-P1.3 | Prueba B1 HTTP, comprobación de tres vencimientos y guion de transporte | Verificado funcionalmente |
| R-P1.3 comparación visual | Captura antes y después de B1, 390 px | Verificado en simulación |
| R-P1.4 | Recorrido Chromium y cuatro capturas a 390 px | Verificado en simulación |
| R-P1.5 | Instalación y arranque con configuración P1-C | Verificado en simulación (commit bcc3350) |

## 4. R-P1.1: rechazo

Prueba automatizada:

R-P1.1 HTTP: rechazo desde sesión propia
bloquea firmas y envío.

Archivo: test/operative.test.mjs.

El rechazo bloquea la versión.
No se prepara un cuerpo, no se registra un intento
y no se ejecuta un envío simulado.

El recorrido Chromium confirma el mensaje de bloqueo
y la desactivación de las acciones correspondientes.

## 5. R-P1.2: recuperación

Pruebas automatizadas:

- R-P1.2 HTTP: respuesta perdida, mismo hash
  y ningún segundo envío.
- R-P1.2 HTTP: fallo confirmado no aplica pagos.

Archivo: test/operative.test.mjs.

Guion: scripts/verify-operative-browser.mjs.

La simulación comprueba:

- Estado pendiente sin confirmación prematura.
- Conservación del hash original.
- Un único intento.
- Un único envío simulado.
- Confirmación posterior mediante Verificar resultado.
- Consultas repetidas sin segundo envío.
- Fallo confirmado sin pagos aplicados.

Estos resultados no acreditan una nueva ejecución
en Stellar testnet.

## 6. R-P1.3: vencimientos y transporte

Se comprobó el formato de hora de Lima,
24 horas y sin segundos.

Se utilizaron zonas horarias distintas en Chromium:
Asia/Tokyo y America/New_York.

Se comprobaron los plazos para decidir,
firmar y liquidar.

El guion scripts/verify-p1-transport.mjs
comprobó los indicadores a 390 y 1440 px.

No inicializó Horizon ni envió transacciones.

Comparación antes y después de B1
([imagen](evidencia-p1/comparacion-b1/acuerdo-antes-despues-390.png)),
pantalla Acuerdo a 390 px, simulación, navegador en zona Asia/Tokyo:

- Antes (web/ui.js de 52728d2): "Plazo para decidir · 1/12/2026,
  11:28:18 p. m." Usa la zona del navegador, con segundos y reloj de 12 h.
- Después: "Plazo para decidir · 01/12/2026, 09:28 (Lima)".
  Hora de Lima, 24 h, sin segundos, etiquetada.

Límite: 52728d2 es un commit solo de documentación. La imagen
"antes" se generó con la interfaz actual y únicamente web/ui.js
de 52728d2, que es la única diferencia B1 que afecta la hora.
No es una captura histórica literal.

## 7. R-P1.4: recorrido móvil

Ancho del viewport: 390 px.

| Captura | Dimensiones reportadas |
|---|---|
| 01-obligaciones.png | 390 x 1258 |
| 02-acuerdo.png | 390 x 1255 |
| 03-autorizaciones.png | 390 x 900 |
| 04-resultado.png | 390 x 905 |
| 05-resultado-fallido.png | 390 x 905 |

La revisión visual independiente confirmó:

- Obligaciones O1 a O5 visibles.
- Empresas A, B, C y D visibles.
- Autorizaciones y Resultado completos.
- Navegación sin superposición.
- Ausencia de secretos visibles.

Durante la captura se reposicionó temporalmente
la navegación fija y se amplió la altura del
viewport cuando fue necesario.

El guion restaura posteriormente las dimensiones
y los estilos originales.

Las imágenes son evidencia documental de página
completa, no capturas literales del viewport
original de un teléfono.

## 8. Incorporación de evidencias

Se incorporan 9 capturas, revisadas visualmente una a una
antes de incorporarlas. Las 5 móviles proceden de P1-B.1,
no de las imágenes defectuosas de P1-B.

Móvil, 390 px de ancho, simulación:

- [Obligaciones](evidencia-p1/movil/01-obligaciones.png)
- [Acuerdo](evidencia-p1/movil/02-acuerdo.png)
- [Autorizaciones](evidencia-p1/movil/03-autorizaciones.png)
- [Resultado confirmado](evidencia-p1/movil/04-resultado.png)
- [Fallo conjunto confirmado](evidencia-p1/movil/05-resultado-fallido.png)

Acceso a la ronda, indicador de transporte:

- [Simulación, 390 px](evidencia-p1/transporte/transporte-simulacion-390.png)
- [Testnet, 390 px](evidencia-p1/transporte/transporte-testnet-390.png)
- [Simulación, 1440 px](evidencia-p1/transporte/transporte-simulacion-1440.png)
- [Testnet, 1440 px](evidencia-p1/transporte/transporte-testnet-1440.png)

Las imágenes móviles son evidencia documental de página
completa, no capturas literales del viewport de un teléfono.
Las demás capturas generadas durante P1 (duplicadas o con
defectos) no se incorporan.

## 9. R-P1.5: reproducción

Guía: [Reproducción local P1](reproduccion-p1.md).

Archivos de configuración de ejemplo:

- .env.example
- .env.testnet.example

Verificación en clon limpio del commit
`bcc3350cab2cfe27bf8851e4ab560b4041b60f5e`
(rama dev/varial-horizon-testnet), 1 de diciembre de 2026:

- Node.js v22.23.5 y npm 10.9.9.
- `npm ci`: correcto, 0 vulnerabilidades.
- `npm test`: 75 de 75 pruebas, 0 fallos.
- Arranque predeterminado (`npm run p0:web`): HTTP 200 e
  indicador "Simulación local · No se envían transacciones a Stellar."
- Arranque con `.env.local` (copia de `.env.example`): HTTP 200 y
  el mismo indicador de simulación.
- Arranque con `.env.testnet.local` (copia de `.env.testnet.example`):
  HTTP 200 e indicador "Stellar TESTNET · Red de pruebas. No se
  utilizan fondos reales." Arranque pasivo: sin wallets, sin
  transacciones, sin fondos.
- `git check-ignore` lista `.env.local` y `.env.testnet.local`;
  los dos archivos `.example` no están ignorados.
- Sin diferencias respecto de 7fe8f61 en src, web, fixtures,
  package.json, package-lock.json ni en los cuatro scripts de servicio.

### Verificación adicional V13 a V18

Clon limpio de GitHub, rama dev/varial-horizon-testnet,
commit `8ca734f14c5271a496bbf04643a30cabd47d7b8f`.

Node.js v22.23.5 y npm 10.9.9.

| Verificación | Resultado |
|---|---|
| V13 | `git diff --check`: exit 0. Los archivos .env.local y .env.testnet.local están ignorados (exit 0); los dos archivos de ejemplo no están ignorados (exit 1). |
| V14 | Directorio de trabajo inicialmente limpio. `npm ci`: exit 0, 0 vulnerabilidades. `npm test`: 75 pruebas aprobadas, 0 fallos. `npm audit`: 0 vulnerabilidades. |
| V15 | Arranque predeterminado sin variables mediante `npm run p0:web`: transporte simulation, HTTP 200 e indicador de simulación correcto. |
| V16 | Arranque mediante `node --env-file=.env.local scripts/operative-web.mjs`: transporte simulation, HTTP 200 e indicador de simulación correcto. |
| V17 | Arranque mediante `node --env-file=.env.testnet.local scripts/operative-web.mjs`: transporte testnet, HTTP 200 e indicador TESTNET correcto en el HTML. Sin Varial ni transacciones. |
| V18 | Comparaciones contra 7fe8f61 de los archivos protegidos: exit 0. Sin modificaciones al producto ni a sus dependencias. |

Indicadores comprobados en las respuestas HTTP:

- Simulación local · No se envían transacciones a Stellar.
- Stellar TESTNET · Red de pruebas. No se utilizan fondos reales.

La comparación contra 7fe8f61 no mostró diferencias en src,
web, fixtures, package.json, package-lock.json ni en los
scripts operative.mjs, operative-web.mjs, round-evidence.mjs
y web-testnet.mjs.

La comparación entre e7fec66 y 8ca734f mostró únicamente
una modificación de README.md. Se registraron cuatro commits
sobre 7fe8f61.

Se retiraron los archivos .env.local, .env.testnet.local y
los diarios SQLite de prueba. Directorio de trabajo final limpio.

Inspección visual manual de la interfaz testnet: NO VERIFICADO.
Recuperación con Varial real en testnet: NO VERIFICADO.

Estado: verificado en simulación. No acredita Varial real ni
Stellar testnet con transacciones.

## 10. Evidencia histórica de Stellar testnet

El recorrido W02 del 27 de noviembre de 2026
documentó el camino exitoso con Varial Wallet
5.53.1 real, en escritorio.

Cuatro conexiones, ocho firmas de mensaje,
dos firmas de transacción y tres pagos.

Hash histórico:

83667c2f095812522f00876bb0f752f15ee2164dbefaa847dd9e54e2b2a29fee

Ledger histórico: 5958983.

Pagos de prueba:

- A a C: 20 XLM.
- A a D: 30 XLM.
- B a D: 10 XLM.

Fuente: [Registro de evidencia W01 y W02](evidencia-web-wallet/README.md).

W02 no acredita recuperación de respuesta perdida
con Varial real.

## 11. Límites y pendientes

- Recuperación desde la web con Varial real
  en Stellar testnet: NO VERIFICADO.

No se acredita funcionamiento de Varial real
en un teléfono físico.

No se acredita ahorro monetario, demanda comercial
ni reducción de costos operativos.

La reducción de volumen de pagos procede del neteo.
Stellar aporta la liquidación atómica.

La prueba de comprensión, G3, el video y la
revisión cruzada final se mantienen fuera
de la implementación de P1.

## 12. Control de cambios

No se modificó el motor de neteo ni se añadieron
funciones al producto durante P1-A, P1-B y P1-B.1.

P1-C incorpora configuración de ejemplo,
protección de archivos privados y documentación.

No se autoriza mediante este expediente
la fusión del PR ni el cierre de issues.
