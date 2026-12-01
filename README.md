# CuyNexo

**Compensación multilateral de deudas entre pequeñas empresas con liquidación atómica en Stellar.**

Prototipo desarrollado para Stellar Codember Perú 2026.

[Repositorio en GitHub](https://github.com/Linder-debug/CuyNexo) · [Evidencia en Stellar testnet](doc/evidencia-web-wallet/README.md)

## Problema y propuesta

Cuando varias pequeñas empresas mantienen deudas cruzadas, liquidar cada obligación por separado puede exigir más transferencias y un mayor volumen de pagos.

CuyNexo permite que un grupo de 3 a 8 empresas calcule sus saldos netos, revise una propuesta común, registre sus consentimientos y liquide únicamente los pagos residuales mediante una transacción de Stellar clásico.

El coordinador organiza la ronda sin custodiar las claves privadas de las empresas ni sustituir sus decisiones o firmas.

El prototipo utiliza datos sintéticos y activos de prueba. No utiliza fondos reales ni acredita demanda comercial validada.

## Ejemplo de funcionamiento

El caso base considera cuatro empresas: A, B, C y D.

| Indicador | Resultado del ejemplo sintético |
|---|---:|
| Volumen bruto de obligaciones | 320 unidades |
| Volumen residual después del neteo | 60 unidades |
| Reducción del volumen de pagos | 81,25 % |
| Empresas participantes | 4 |
| Pagadores | 2 |
| Pagos residuales | 3 |

Saldos netos:

| Empresa | Saldo neto |
|---|---:|
| A | -50 |
| B | -10 |
| C | +20 |
| D | +40 |

Pagos residuales:

| Origen | Destino | Importe |
|---|---|---:|
| A | C | 20 |
| A | D | 30 |
| B | D | 10 |

La reducción del 81,25 % corresponde exclusivamente al volumen de pagos de este ejemplo sintético. No representa ahorro monetario validado, reducción de comisiones ni una ventaja atribuible a blockchain.

El cálculo del neteo no autoriza por sí mismo ningún pago.

## ¿Por qué Stellar?

El neteo se calcula fuera de blockchain mediante un algoritmo determinista en TypeScript.

Stellar permite reunir los pagos residuales de diferentes pagadores en una única transacción clásica, con las firmas de las cuentas fuente correspondientes y liquidación atómica de las operaciones.

Si una operación de pago falla, ninguna de las operaciones de pago de esa transacción se aplica. La comisión y otros efectos de cuenta deben considerarse por separado.

Esta propiedad se documentó mediante:

- B01: tres pagos aplicados correctamente en una transacción.
- B02: fallo de la última operación, sin aplicación de ninguno de los pagos.
- W01 y W02: recorridos con Varial real y liquidación en Stellar testnet.

El prototipo utiliza transacciones clásicas de Stellar, no contratos inteligentes de Soroban.

## Alcance del P0

- Entre 3 y 8 participantes, con importes exactos y neteo determinista.
- Una ronda activa por instalación local.
- Congelación de versiones del acuerdo mediante SHA-256.
- Consentimiento unánime ligado a la versión congelada.
- Bloqueo ante rechazo, cancelación, sustitución o vencimiento, según el estado de la versión.
- Preparación de una transacción clásica con los pagos residuales.
- Firmas separadas sobre el mismo cuerpo de transacción.
- Liquidación mediante transporte simulado o Horizon testnet.
- Persistencia del intento antes del envío y recuperación por hash.
- Consulta del resultado y descarga de evidencia de la ronda.
- Vista histórica de revisión y comparación con transferencias independientes simuladas.

## Roles y responsabilidades

| Acción | Coordinador | A | B | C | D |
|---|---|---|---|---|---|
| Cargar obligaciones y calcular neteo | Sí | No | No | No | No |
| Asignar cuentas públicas y congelar versión | Sí | No | No | No | No |
| Firmar desafío de identificación | No | Sí | Sí | Sí | Sí |
| Aceptar o rechazar la versión | No | Sí | Sí | Sí | Sí |
| Preparar pagos para firma | Sí | No | No | No | No |
| Firmar transacción del caso base | No | Sí | Sí | No | No |
| Enviar o retransmitir el intento | Sí | No | No | No | No |
| Consultar resultado y descargar evidencia | Sí | Sí | Sí | Sí | Sí |

En el caso base, A es la cuenta fuente global de la transacción y la responsable de la comisión. A y B son las cuentas fuente de las operaciones de pago.

C y D deben consentir el acuerdo, pero no necesitan firmar la transacción porque no son cuentas fuente de los pagos ni de la transacción global.

En otros escenarios, los firmantes requeridos se determinan a partir de la cuenta fuente global y de las cuentas fuente de las operaciones.

El coordinador trabaja con direcciones públicas, pruebas de consentimiento y sobres firmados. No recibe ni necesita semillas o claves privadas de las empresas.

## Flujo de la aplicación

### 1. Acceso y preparación del acuerdo

El coordinador accede mediante un código privado generado por el servidor. El comando `npm run p0:web` imprime el código inicial. Tras una autenticación correcta, el código utilizado se invalida y el servidor iniciado mediante ese comando imprime un nuevo código para el reingreso.

Carga las obligaciones, calcula el neteo, asigna las direcciones públicas y selecciona la cuenta fuente de la transacción.

Al congelar la versión, los datos del acuerdo quedan vinculados a su hash SHA-256.

### 2. Identificación y consentimiento

Cada empresa utiliza su propia sesión y wallet.

La identificación emplea un desafío firmado mediante SEP-53, independiente del consentimiento del acuerdo.

El consentimiento identifica la ronda, la versión, el hash del acuerdo, la empresa participante y su decisión.

Todos los participantes deben aceptar la misma versión vigente antes de preparar los pagos.

Un rechazo bloquea esa versión. Para continuar se necesita una nueva versión con sus correspondientes consentimientos.

El coordinador puede cancelar una versión activa antes de que se reserve el intento de liquidación. La cancelación bloquea sus firmas y envío.

### 3. Preparar pagos para firma

Una vez aprobado el acuerdo, el coordinador prepara el cuerpo de la transacción.

En modo testnet se consultan la secuencia de la cuenta fuente y la tarifa base de Horizon.

El acuerdo web establece un tope de comisión de 10 000 stroops, equivalente a 0.001 XLM.

La comisión de la transacción se calcula a partir de la tarifa base y el número de operaciones. Si supera el tope, la preparación se bloquea.

El cuerpo contiene los pagos aprobados y un memo de tipo hash correspondiente al hash del acuerdo.

El cuerpo preparado se guarda localmente y se reutiliza al recargar la página.

### 4. Firmas de transacción

A y B firman por separado el mismo cuerpo de transacción en el caso base.

El adaptador comprueba que las firmas correspondan a las cuentas fuente requeridas y que el cuerpo no haya sido modificado.

Las firmas inválidas, inesperadas o duplicadas no se aceptan como parte de un sobre válido.

No se permite el envío mientras falten las firmas requeridas.

### 5. Vencimientos

La aplicación distingue tres plazos:

- Plazo para decidir sobre el acuerdo.
- Plazo para liquidar la versión aprobada.
- Plazo para firmar y utilizar el cuerpo preparado.

La ventana de la transacción, `maxTime`, se limita al menor valor entre el plazo de liquidación y cinco minutos desde la preparación del cuerpo, expresado en segundos.

La interfaz presenta los vencimientos en la zona horaria America/Lima, con formato de 24 horas y sin segundos.

El formato visual no modifica los instantes almacenados ni las reglas de vencimiento.

### 6. Envío y confirmación

Solo el coordinador puede ordenar el envío.

Antes de realizar la llamada de envío, se persiste un intento único asociado a la ronda y versión, con el hash de transacción y el sobre firmado.

En el flujo normal, sin pérdida de respuesta:

1. Se reserva el intento.
2. Se envía la transacción mediante el transporte configurado.
3. Se consulta el resultado utilizando el mismo hash.
4. Se verifica el recibo.
5. Se registra el resultado confirmado o fallido.

La aplicación no considera que una respuesta de envío sea suficiente para acreditar la liquidación.

### 7. Resultado y evidencia

Desde Resultado, las empresas pueden consultar el estado de la ronda y sus importes pagados o recibidos.

La función **Verificar resultado** consulta el intento por su hash. No envía una nueva transacción.

La función **Descargar evidencia de la ronda** genera un archivo JSON saneado que puede incluir:

- Origen de la evidencia: simulación o testnet.
- Acuerdo, versión y hash.
- Decisiones y firmantes.
- Importes previstos y resultados por empresa.
- Hash de transacción, ledger y comisión.
- Operaciones y estado del intento.
- Saldos observados y tiempos, cuando están disponibles.

Los datos no disponibles se representan mediante valores nulos.

Los saldos observados pueden incluir actividad ajena a la ronda. Los tiempos registrados pueden incluir demoras de consulta o reinicios.

La exportación no incluye firmas criptográficas en bruto ni sobres XDR.

## Arquitectura

| Componente | Tecnología o responsabilidad |
|---|---|
| Motor de neteo | TypeScript |
| Interfaz | HTML, CSS y JavaScript |
| Servidor local | Node.js |
| Persistencia | SQLite mediante node:sqlite |
| Integridad del acuerdo | SHA-256 |
| Identificación y consentimiento | SEP-53 |
| Wallet | Varial |
| Adaptador de liquidación | Stellar clásico |
| Transporte externo | Horizon testnet |

### Componentes principales

- `src/netting.ts`: cálculo determinista de los pagos residuales.
- `src/agreements.ts`: rondas, versiones, consentimientos e intentos de liquidación.
- `src/consents.ts`: mensajes y verificación de consentimientos.
- `src/stellar-classic.ts`: preparación del cuerpo, validación y reunión de firmas.
- `src/settlement-coordinator.ts`: reserva del intento, envío y reconciliación.
- `scripts/operative.mjs`: servicio operativo y persistencia de la web.
- `scripts/operative-web.mjs`: servidor HTTP, sesiones y autorización por rol.
- `scripts/web-testnet.mjs`: transporte hacia Horizon testnet.
- `scripts/round-evidence.mjs`: observaciones y exportación saneada.
- `web/operative.html` y `web/ui.js`: interfaz operativa.

### Persistencia y recuperación

El sistema conserva un intento de liquidación por ronda y versión.

El intento, el hash y el sobre firmado se guardan en SQLite antes de llamar al transporte de envío.

Si se repite una solicitud de envío para una versión con intento existente, el coordinador reconcilia el intento por su hash en lugar de generar otro pago.

Si se pierde la respuesta o no se obtiene confirmación, el intento permanece en estado `RECONCILING`.

Una interrupción de comunicación no demuestra que el pago haya fallado.

La consulta por hash es pasiva: no retransmite automáticamente.

En modo testnet, la retransmisión requiere:

1. Una acción explícita del coordinador.
2. Una consulta por el hash original que devuelva ausencia, identificada mediante `NotFoundError` del SDK de Horizon (404).
3. Un intento todavía no confirmado y sin evidencia discordante.
4. Que no haya vencido `maxTime` ni el plazo de liquidación.
5. Que el sobre persistido coincida con el original y conserve el mismo hash.

El servicio utiliza además una reserva temporal para impedir retransmisiones concurrentes dentro de su ventana de control.

Si falla la comunicación con Horizon o se recibe un recibo discordante, la retransmisión queda bloqueada.

Un 404 temporal no acredita un fallo definitivo.

Si vence la ventana de la transacción y el resultado continúa incierto, el intento permanece en revisión. No se crea automáticamente una nueva transacción.

### Verificación del recibo

El coordinador comprueba, entre otros datos:

- Hash de transacción.
- Número de operaciones.
- Validez del ledger informado.
- Correspondencia del cuerpo recuperado.
- Comisión informada y cuenta fuente cuando está disponible.

Los estados finales distinguen una transacción exitosa (`SETTLED`) de una transacción fallida (`FAILED`).

Una evidencia discordante mantiene el intento en reconciliación.

Los diarios de simulación y testnet son independientes y utilizan marcadores incompatibles para evitar reutilizar accidentalmente una base de un transporte en el otro.

Documentación:

- [Arquitectura](doc/arquitectura.md)
- [Diagrama de arquitectura](doc/diagrama-arquitectura.md)
- [Especificación](spec.md)
- [Registro de decisiones](decisions.md)
- [Resultados y límites de T04](doc/resultados-t04.md)
- [Reproducción local P1](doc/reproduccion-p1.md)
- [Expediente de verificación P1](doc/resultados-p1.md)
- Configuración de ejemplo: [`.env.example`](.env.example) (simulación) y [`.env.testnet.example`](.env.testnet.example) (testnet)

## Seguridad y controles

### Identificación y sesiones

- El coordinador utiliza un código privado que se invalida tras una autenticación correcta. El comando `npm run p0:web` imprime el código inicial y los nuevos códigos de reingreso.
- Cada participante se identifica con la cuenta pública asignada en el acuerdo.
- El desafío SEP-53 de sesión contiene el propósito, origen, ronda, hash de versión, participante, dirección, vencimiento y nonce.
- El desafío vence después de dos minutos y se consume al intentar utilizarlo.
- El servidor verifica la firma del desafío antes de crear la sesión.
- Las sesiones tienen una vigencia de una hora y utilizan cookies HttpOnly y SameSite=Strict.
- El cierre de sesión revoca la sesión correspondiente.

### Autorización y firmas

- El servidor distingue los roles de coordinador y participante.
- Las acciones de cálculo, congelación, cancelación, preparación, envío y retransmisión están reservadas al coordinador.
- Los participantes firman sus propios mensajes de consentimiento y, cuando corresponde, el cuerpo de la transacción.
- El consentimiento queda vinculado a la versión congelada.
- Las firmas y la integridad del cuerpo se comprueban antes de permitir la liquidación.
- Las semillas y claves privadas permanecen en las wallets de los participantes.

### Aislamiento local y de red

- El servidor operativo escucha únicamente en `127.0.0.1:8765`.
- El servidor valida el host y el origen de las solicitudes operativas.
- Las dependencias de interfaz, incluido el SDK de Varial, se sirven localmente.
- La política de seguridad de contenido restringe los recursos y conexiones de la página a su propio origen.
- SQLite almacena localmente los acuerdos, consentimientos, cuerpos e intentos.
- Los diarios de simulación y testnet están separados.
- El único destino de pagos externo configurado en la aplicación es `https://horizon-testnet.stellar.org`.
- El transporte verifica que la transacción corresponda a Stellar testnet.

La extensión Varial es un proceso independiente y puede realizar sus propias consultas de red.

Estos controles corresponden al alcance de un prototipo local. No constituyen una auditoría de seguridad ni una certificación para producción.

## Ejecutar localmente

### Requisitos

- Node.js 22.13.0 o superior.
- npm.
- Navegador web.
- Varial Wallet 5.53.1 para reproducir el recorrido con extensión real documentado en W01 y W02.
- Cuatro perfiles desechables de navegador para las empresas y un quinto perfil para el coordinador, sin wallet, en el caso base.
- Conexión a Internet para instalar dependencias y operar contra Horizon testnet.

La interfaz utiliza `@stellar/varial-sdk` 7.0.0 y `@stellar/stellar-sdk` 16.4.1, fijados en las dependencias del proyecto.

La versión 5.53.1 corresponde a la extensión de navegador utilizada en los ensayos, no a la versión del SDK de Varial.

Desde la raíz del repositorio:

```sh
npm ci --ignore-scripts --no-audit --no-fund
```

Si la caché de npm contiene todas las dependencias:

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
```

### Modo simulación (predeterminado)

Desde una terminal privada e interactiva:

```sh
npm run p0:web
```

Abrir http://127.0.0.1:8765.

La interfaz debe mostrar:

**Simulación local · No se envían transacciones a Stellar.**

El transporte simulado no envía transacciones a la red Stellar.

La interacción con la wallet es independiente de la selección del transporte. Es posible ensayar identificación, consentimiento y firmas con Varial real utilizando cuentas desechables sin fondos y pagos simulados.

El recorrido automatizado de Chromium utiliza firmantes de prueba.

La base predeterminada es `cuynexo-web.sqlite`.

### Modo Stellar testnet

Desde una terminal privada e interactiva:

```sh
CUYNEXO_TRANSPORT=testnet npm run p0:web
```

En PowerShell:

```powershell
$env:CUYNEXO_TRANSPORT = "testnet"
npm run p0:web
```

Abrir http://127.0.0.1:8765.

La interfaz debe mostrar:

**Stellar TESTNET · Red de pruebas. No se utilizan fondos reales.**

La base predeterminada es `cuynexo-testnet.sqlite`.

La variable `CUYNEXO_DB` permite seleccionar una ruta privada específica para el diario.

#### Preparación de cuentas y recorrido

1. Crear cuatro cuentas desechables en perfiles independientes de Varial Wallet 5.53.1 y seleccionar Testnet. No utilizar perfiles personales.
2. Abrir la aplicación en los cuatro perfiles de las empresas y en el perfil del coordinador.
3. Introducir el código privado del coordinador impreso por `npm run p0:web`. Tras una autenticación correcta, el código utilizado queda invalidado.
4. Cargar el ejemplo, calcular el neteo, asignar las cuatro direcciones públicas y congelar la versión.
5. Identificar a cada empresa mediante su desafío SEP-53 y registrar los cuatro consentimientos.
6. Antes de preparar el cuerpo, comprobar que las cuentas existen y están activas en testnet, con XLM de prueba suficiente para pagos, reservas y comisión. En W02 se activaron las cuatro cuentas mediante Friendbot después de los consentimientos y antes de preparar el cuerpo.
7. Pulsar **Preparar pagos para firma**. Esta es la primera lectura externa de Horizon realizada por la aplicación en el recorrido inicial: obtiene la secuencia de la cuenta fuente y la tarifa base, y aplica el tope del acuerdo.
8. A y B revisan y firman el mismo cuerpo dentro de su ventana de vigencia.
9. El coordinador pulsa **Enviar a Stellar testnet**.
10. Pulsar **Verificar resultado** y, si corresponde, descargar la evidencia saneada de la ronda.

La aplicación no crea ni financia cuentas. La activación y obtención de XLM de prueba se realizan fuera de CuyNexo.

Las cuentas deben dedicarse a la ronda para evitar cambios de secuencia durante la preparación y las firmas.

El inicio del servidor, la carga de obligaciones, la congelación y los consentimientos no necesitan contactar Horizon desde la aplicación.

Si falla la lectura inicial de Horizon, se conserva la ronda.

Detener el servidor con Ctrl+C.

En PowerShell, eliminar la variable de transporte antes de regresar al modo predeterminado:

```powershell
Remove-Item Env:CUYNEXO_TRANSPORT -ErrorAction SilentlyContinue
```

[Procedimiento por rol, selección de transporte y matriz R01–R06](doc/varial-horizon.md).

### Ensayo de recuperación en simulación

Para ensayar una pérdida de respuesta:

```sh
CUYNEXO_SIM=lost-response CUYNEXO_DB=cuynexo-recovery.sqlite npm run p0:web
```

Utilizar una base de simulación nueva para el ensayo inicial.

Después de producirse la interrupción simulada, detener y reiniciar el servidor con el mismo comando y la misma base.

Renovar las sesiones y consultar el intento existente por su hash.

El escenario `before-send` permite ensayar una interrupción simulada anterior a la llamada de envío y la retransmisión del sobre persistido.

Estos escenarios son simulaciones y no acreditan una nueva ejecución contra Stellar testnet.

## Pruebas y reproducción

Ejecutar:

```sh
npm test
```

Con las dependencias instaladas, también puede ejecutarse:

```sh
npm --offline test
```

El comando compila TypeScript y ejecuta las pruebas automatizadas de Node.js.

### Resultados registrados

| Referencia | Pruebas locales |
|---|---:|
| T06 | 54/54 |
| Base web operativa | 66/66 |
| W01, 26 de noviembre | 69/69 |
| W02, 27 de noviembre | 71/71 |
| B1, 30 de noviembre, commit c786f24 | 72/72 |
| P1, 1 de diciembre, commit e7fec66 (tres commits sobre 7fe8f61) | 75/75 |

Las **72 de 72 pruebas fueron reproducidas localmente en el commit `c786f24a996c81179bdc80a3d460b8814760cd60`**.

Estas cifras corresponden a pruebas locales, no a transacciones ejecutadas en Stellar testnet.

La fila P1 corresponde a pruebas locales en simulación. La comparación visual anterior y posterior a B1 quedó verificada en simulación (con el límite descrito en el [expediente P1](doc/resultados-p1.md)). Sigue sin verificar la recuperación desde la interfaz con Varial real en testnet; el detalle está en el mismo expediente.

El recorrido automatizado de Chromium con firmantes efímeros también se verificó a 1440 px y 390 px antes de B1. No equivale a una prueba de Varial real en un dispositivo móvil.

### Reproducir el cálculo y la comparación histórica

```sh
npm run --silent demo:neteo
npm run --silent demo:b05
```

El cálculo del caso base devuelve `3200000000` unidades mínimas brutas y `600000000` unidades mínimas residuales.

B05 utiliza evidencia archivada de testnet y una comparación simulada con transferencias independientes.

[Evidencia JSON B05](doc/evidencia-t05/B05.json).

### Vista histórica de revisión

```sh
npm run demo:web
```

Abrir http://127.0.0.1:4173.

La vista histórica es de solo lectura y permite consultar escenarios y resultados archivados.

Para seguir el mismo intento B04 antes y después de la recuperación:

- [B04 verificando, empresa C](http://127.0.0.1:4173/?caso=b04-pendiente&empresa=C#resultado)
- [B04 recuperado, empresa C](http://127.0.0.1:4173/?caso=b04-recuperado&empresa=C#resultado)

Ambas vistas representan el mismo hash archivado. No realizan una nueva liquidación.

Si el puerto está ocupado:

```sh
npm run demo:web -- --port 4174
```

En ese caso, utilizar el puerto 4174 en las direcciones anteriores.

Esta vista no sustituye a la web operativa iniciada mediante `npm run p0:web`.

## Evidencia en Stellar testnet

Las siguientes ejecuciones se realizaron con cuentas de prueba y datos sintéticos.

| Caso | Ledger | Resultado registrado | Transacción | Evidencia |
|---|---:|---|---|---|
| B01 | 5922890 | Tres pagos aplicados | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/6052425d894e9d0f5b8708b4982594ee2daeb378b76967796d33a5eae914a803) | [B01.json](doc/evidencia-t04/B01.json) |
| B02 | 5922896 | Fallo de la última operación; cero pagos aplicados; comisión cobrada a A | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/a17b79d73a4ad0420ba1b3d9963cca4f88f510356b85a57b065a586ecb2b0886) | [B02.json](doc/evidencia-t04/B02.json) |
| B04 | 5922902 | Recuperación tras respuesta perdida mediante el mismo hash | [Stellar Expert](https://stellar.expert/explorer/testnet/tx/f9f35fa7281040f4678ed781ddcb71e56493b665ef82c97e4760649c66b0b8c8) | [B04.json](doc/evidencia-t04/B04.json) |
| W01 | 5938099 | Recorrido con Varial real e interfaz anterior | [Horizon](https://horizon-testnet.stellar.org/transactions/6ab275cabda0b3d9c5154dfba56d3c485c03f75b115548d3582dfc12343e9c6e) | [Registro W01](doc/evidencia-web-wallet/README.md) |
| W02 | 5958983 | Recorrido con Varial real e interfaz integrada | [Horizon](https://horizon-testnet.stellar.org/transactions/83667c2f095812522f00876bb0f752f15ee2164dbefaa847dd9e54e2b2a29fee) | [Registro W02](doc/evidencia-web-wallet/README.md) |

B03 documenta adicionalmente los rechazos por firma faltante y vencimiento del sobre. No se observó inclusión durante el sondeo posterior.

B01 a B04 corresponden a pruebas históricas mediante scripts, anteriores a la integración web actual.

- [Registro de ejecuciones B01–B04](doc/evidencia-t04/registro-ejecuciones.md)
- [Evidencia B03](doc/evidencia-b03/README.md)
- [Comparación B05](doc/evidencia-t05/README.md)
- [Recorridos W01 y W02, cuentas públicas y capturas](doc/evidencia-web-wallet/README.md)

Las transacciones y cuentas de testnet pueden dejar de estar disponibles cuando la red de pruebas se reinicia. Los registros del repositorio conservan la evidencia histórica.

### W02: recorrido integrado con Varial real

Fecha: 27 de noviembre de 2026.

Extensión: Varial Wallet 5.53.1.

Commit de la ejecución: `52728d2`.

| Comprobación | Resultado registrado |
|---|---|
| Conexiones de empresas | 4/4 |
| Firmas de identificación | 4/4 |
| Firmas de consentimiento | 4/4 |
| Firmas de transacción | 2/2 |
| Envíos por el coordinador | 1 |
| Pagos aplicados | 3 |
| Volumen liquidado | 60 XLM de prueba |
| Ledger | 5958983 |
| Comisión de la transacción | 300 stroops (0.00003 XLM) |

Hash:

`83667c2f095812522f00876bb0f752f15ee2164dbefaa847dd9e54e2b2a29fee`

[Consultar transacción en Horizon testnet](https://horizon-testnet.stellar.org/transactions/83667c2f095812522f00876bb0f752f15ee2164dbefaa847dd9e54e2b2a29fee).

La empresa C pulsó «Verificar resultado» y visualizó 20 XLM de prueba recibidos. La vista ya mostraba el resultado confirmado antes de pulsar el botón.

El ensayo utilizó la función `application(...)` del servidor en modo testnet, iniciada desde un guion de prueba.

No acredita una ejecución completa iniciada mediante el comando `npm run p0:web`.

#### Capturas de la ejecución W02

**Coordinador antes de enviar:**

![Coordinador antes de enviar](doc/evidencia-web-wallet/w02/06-antes-de-enviar.png)

**Resultado confirmado:**

![Resultado del coordinador](doc/evidencia-web-wallet/w02/07-resultado-coordinador.png)

**Resultado verificado por la empresa C:**

![Resultado de C](doc/evidencia-web-wallet/w02/08-resultado-verificado-C.png)

Las capturas corresponden a W02, antes de los ajustes visuales de B1. No representan una nueva ejecución posterior a B1.

## Alcance y límites de las evidencias

- Prototipo local con datos sintéticos y activos de prueba.
- Sin demanda comercial ni ahorro monetario validados.
- W02 acredita el camino exitoso con Varial real, en escritorio y para una sola ronda de cuatro empresas.
- No se probó con la extensión real desde esta interfaz contra testnet el rechazo de una empresa, la pérdida de respuesta, la recuperación ni «Verificar resultado» en un intento incierto.
- B04 documenta recuperación por hash mediante un script en testnet.
- Las pruebas automáticas y Chromium aportan cobertura adicional con transporte simulado y firmantes de prueba.
- B1 incorporó el formato de vencimientos y la diferenciación del transporte después de W02. No constituye una nueva ejecución con Varial real.
- No existe una medición representativa de tiempos de liquidación. W01 registró una observación individual de aproximadamente cinco segundos.
- No se modelaron las comisiones de las transferencias independientes.
- La prueba de comprensión con personas y la revisión independiente permanecen pendientes.
- La aplicación se ejecuta localmente. No se acredita un despliegue público.

## Documentación de entrega

- [Plan y materiales de referencia](doc/README.md)
- [Expediente A/B e informe de pruebas SDD](doc/evidencia-t06/expediente-sdd.md)
- [Controles de gobernanza y seguridad](doc/evidencia-t06/gobernanza.md)
- [Cobertura de controles web](doc/resultados-controles-web.md)
- [Guion de comprensión](doc/evidencia-t05/comprension.md)
- [Guion de demo de tres minutos](doc/guion-demo-3min.md)
- [Matriz de verificación y procedimiento por rol](doc/varial-horizon.md)
- [Registro de decisiones](decisions.md)

El video final de demostración está pendiente de grabación y publicación.

El cierre formal de G0 no está acreditado en la documentación disponible. Los criterios de aceptación y las verificaciones pendientes se conservan en el registro de decisiones y los issues.

La actualización de este README no implica el cierre de los issues ni la aprobación formal de la entrega.

## Protección de información y publicación

Publicar únicamente documentación saneada y datos sintéticos.

No publicar:

- Semillas, claves privadas o frases de recuperación, incluso de testnet.
- Contraseñas, tokens, cookies o códigos de acceso.
- Archivos `.env`.
- Bases SQLite locales ni perfiles de navegador.
- Firmas criptográficas en bruto.
- Sobres XDR firmados que puedan ejecutarse.
- Información empresarial real.
- Capturas, conversaciones o materiales privados.

La evidencia descargable de la ronda no incluye las firmas en bruto ni los sobres de transacción.

Las capturas deben revisarse antes de publicarse.

La copia revisada del plan excluye enlaces privados. Los documentos originales de trabajo y las conversaciones privadas no forman parte de la publicación.

## Autoría, uso de IA y licencia

**Único integrante actual:** Linder López Rivera.

**Aporte histórico:** Gonzalo López (Gonza) propuso evaluar Rust con Python durante la discusión inicial del stack.

Se utilizó inteligencia artificial para apoyar la planificación, documentación, implementación y revisión técnica, según el registro de decisiones.

La inicialización del proyecto se realizó sin incorporar código propio previo.

Las dependencias de terceros están declaradas en [package.json](package.json).

**Licencia del proyecto pendiente de definir.** La publicación del repositorio no concede por sí sola una licencia abierta.

## Stellar Codember Perú 2026

- Plazo de registro del repositorio en el Hub: 25 de noviembre de 2026, 23:59, hora de Lima.
- Entrega final: 4 de diciembre de 2026, 23:59, hora de Lima.
- Video de demostración: máximo tres minutos.

La creación del repositorio y su registro en el Hub son pasos distintos.

El registro del repositorio para el checkpoint fue confirmado por Linder.

[Bases del evento](https://stellar.mintedinpe.com/codember/bases#entregables).
