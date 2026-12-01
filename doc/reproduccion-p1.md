# CuyNexo · Reproducción local P1

## 1. Alcance

CuyNexo es un prototipo de neteo multilateral y
liquidación atómica mediante Stellar clásico.

Utiliza datos sintéticos. No presta servicios
financieros reales ni custodia fondos.

La aplicación se ejecuta exclusivamente en loopback.

## 2. Requisitos

- Git.
- Node.js 22.13.0 o superior.
- npm.
- Una terminal privada.
- Navegador compatible.
- Varial Wallet 5.53.1 para el recorrido manual
  con la extensión real.

La versión de Node.js utilizada en las verificaciones
independientes de P1-A y P1-B fue 22.23.5.

Las pruebas automatizadas no requieren cuentas
financiadas ni una conexión a Stellar testnet.

## 3. Instalación

Desde un clon limpio del repositorio:

    git clone https://github.com/Linder-debug/CuyNexo.git
    cd CuyNexo
    git switch dev/varial-horizon-testnet
    git rev-parse HEAD
    node --version
    npm --version
    npm ci
    npm test

Si el repositorio permanece privado, el operador
necesita acceso autorizado.

La instalación requiere acceso al registro de npm
o una caché completa de las dependencias.

El comando npm test compila TypeScript y ejecuta
las pruebas automatizadas.

La meta de aceptación de P1 es 75 pruebas aprobadas
y cero fallos.

Consultar resultados-p1.md para distinguir resultados
reproducidos de comprobaciones pendientes.

## 4. Arranque predeterminado

    npm run p0:web

Abrir:

    http://127.0.0.1:8765

El transporte predeterminado es simulación.

El servidor imprime un código privado de acceso
del coordinador en la terminal.

Tras una autenticación correcta, el código utilizado
se invalida y se imprime uno nuevo para reingreso.

No compartir ni capturar estos códigos.

## 5. Configuración mediante archivo de entorno

Los archivos de ejemplo no contienen secretos.

### Simulación: Linux y macOS

    cp .env.example .env.local
    npm run build
    node --env-file=.env.local scripts/operative-web.mjs

### Simulación: Windows PowerShell

    Copy-Item .env.example .env.local
    npm run build
    node --env-file=.env.local scripts/operative-web.mjs

### Stellar testnet: Linux y macOS

    cp .env.testnet.example .env.testnet.local
    npm run build
    node --env-file=.env.testnet.local scripts/operative-web.mjs

### Stellar testnet: Windows PowerShell

    Copy-Item .env.testnet.example .env.testnet.local
    npm run build
    node --env-file=.env.testnet.local scripts/operative-web.mjs

Antes de cambiar de transporte, detener el servidor
anterior con Ctrl+C.

Las variables ya definidas en el entorno del proceso
pueden prevalecer sobre las del archivo de entorno.

Comprobar siempre el indicador de transporte
que aparece en la interfaz antes de operar.

## 6. Variables admitidas

| Variable | Valores o función |
|---|---|
| CUYNEXO_TRANSPORT | simulation o testnet |
| CUYNEXO_SIM | success, failure, lost-response, before-send |
| CUYNEXO_DB | Ruta del diario SQLite |

CUYNEXO_SIM solo determina el comportamiento
del transporte de simulación.

El servidor utiliza el puerto 8765 y escucha
en 127.0.0.1.

No reutilizar el diario de simulación en testnet
ni el diario de testnet en simulación.

Conservar el mismo diario cuando se necesite
recuperar un intento incierto.

## 7. Recorrido operativo

1. Entrar como coordinador.
2. Cargar el ejemplo de cuatro empresas.
3. Calcular el acuerdo.
4. Asignar cuatro direcciones públicas de prueba.
5. Congelar la versión.
6. Identificar cada empresa en su propia sesión.
7. Obtener los cuatro consentimientos.
8. Pulsar Preparar pagos para firma.
9. Obtener las firmas de A y B.
10. Enviar mediante el transporte seleccionado.
11. Pulsar Verificar resultado.
12. Descargar evidencia de la ronda.

En el ejemplo, cinco obligaciones por 320 unidades
producen tres pagos por 60 unidades.

La reducción de volumen procede del neteo.
No constituye ahorro monetario validado.

Stellar aporta la liquidación atómica de los pagos
incluidos en una transacción.

## 8. Precauciones para testnet

Utilizar exclusivamente cuentas efímeras de prueba
y XLM de Stellar testnet.

Mantener las claves privadas dentro de las wallets.

El recorrido manual utiliza cuatro perfiles de
empresa separados y una sesión de coordinación.

Las cuentas necesarias deben estar activas y disponer
de fondos de prueba suficientes antes de preparar
los pagos para firma.

La aplicación no crea ni financia cuentas.

La preparación puede consultar Horizon para obtener
la secuencia y la comisión base.

Solo el coordinador puede enviar el intento.

Ante un resultado incierto, utilizar Verificar
resultado y conservar el diario y el hash.

No crear una segunda liquidación para resolver
la incertidumbre del intento original.

Consultar varial-horizon.md para los controles
y condiciones del recorrido.

## 9. Verificación automatizada en navegador

Las herramientas Chromium se mantienen fuera de las
dependencias del proyecto.

Se requiere una instalación externa compatible
de puppeteer-core y un ejecutable Chromium, o la
alternativa @sparticuz/chromium ya utilizada.

Variables del guion de comprobación:

| Variable | Función |
|---|---|
| CUYNEXO_BROWSER_TOOLS | Directorio externo de herramientas |
| CUYNEXO_CHROME | Ruta opcional del ejecutable Chromium |
| CUYNEXO_WIDTH | Ancho del viewport |
| CUYNEXO_BROWSER_TZ | Zona horaria del navegador |
| CUYNEXO_P1_MODE | lost-response o failure |
| CUYNEXO_EVIDENCE_DIR | Directorio de capturas |

Ejemplo para Linux y macOS, con las herramientas
externas previamente configuradas:

    npm run build

    CUYNEXO_WIDTH=390 \
    CUYNEXO_BROWSER_TZ=Asia/Tokyo \
    CUYNEXO_P1_MODE=lost-response \
    node scripts/verify-operative-browser.mjs

    CUYNEXO_WIDTH=390 \
    CUYNEXO_P1_MODE=failure \
    node scripts/verify-operative-browser.mjs

Para comprobar los indicadores de transporte:

    CUYNEXO_WIDTH=390 \
    CUYNEXO_EVIDENCE_DIR=/ruta/privada/capturas \
    node scripts/verify-p1-transport.mjs

Estos guiones utilizan transporte simulado o
comprobaciones pasivas del indicador testnet.

No constituyen pruebas con Varial real ni nuevas
liquidaciones en Stellar testnet.

## 10. Protección de información

No publicar:

- Semillas ni claves privadas.
- Códigos de acceso del coordinador.
- Cookies o credenciales de sesión.
- Sobres firmados reutilizables.
- Diarios SQLite.
- Archivos privados de configuración.
- Perfiles privados de navegador.

Las capturas se generan inicialmente fuera
del repositorio.

Revisarlas antes de incorporarlas al expediente.

## 11. Evidencia y límites

Consultar:

- [Resultados P1](resultados-p1.md)
- [Adenda web operativa](adenda-alcance-web-operativo.md)
- [Evidencia histórica con wallet real](evidencia-web-wallet/README.md)

La recuperación desde la web con Varial real
en testnet continúa pendiente de verificación.

Las capturas móviles de página completa
reposicionan temporalmente la navegación para
evitar superposiciones. No modifican el producto.
