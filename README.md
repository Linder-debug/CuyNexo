# CuyNexo

**Compensación multilateral de deudas entre pequeñas empresas con liquidación atómica en Stellar.**

Proyecto desarrollado para Stellar Codember Perú 2026.

[Ver video de demostración (2:55)](https://youtu.be/tRwIG-nSGuw) · [Repositorio](https://github.com/Linder-debug/CuyNexo)

## Problema

Cuando varias pequeñas empresas mantienen deudas cruzadas, pagar cada obligación individualmente puede exigir más transferencias y un mayor volumen de pagos.

## Solución

CuyNexo permite que grupos de 3 a 8 empresas calculen sus saldos netos, aprueben un acuerdo común y liquiden únicamente los pagos residuales mediante una transacción de Stellar.

El coordinador organiza la ronda sin custodiar las claves privadas de los participantes ni sustituir sus decisiones o firmas.

## Ejemplo de funcionamiento

Caso sintético de cuatro empresas: A, B, C y D.

| Indicador | Resultado |
|---|---|
| Volumen original de obligaciones | 320 unidades |
| Volumen residual | 60 unidades |
| Reducción del volumen de pagos | 81,25 % |
| Empresas participantes | 4 |
| Pagadores | 2 |
| Pagos residuales | 3 |

Los pagos resultantes son:

| Origen | Destino | Importe |
|---|---|---|
| A | C | 20 |
| A | D | 30 |
| B | D | 10 |

El 81,25 % corresponde a la reducción del volumen de pagos del ejemplo sintético. No representa un ahorro monetario validado.

## ¿Por qué Stellar?

El neteo se calcula fuera de blockchain mediante un algoritmo determinista.

Stellar permite reunir los tres pagos residuales en una única transacción clásica, autorizada por las cuentas fuente correspondientes y con ejecución atómica de sus operaciones de pago.

Si una operación falla, ninguno de los pagos se aplica. La comisión y otros efectos de cuenta se consideran por separado.

CuyNexo utiliza Stellar clásico, no contratos inteligentes de Soroban.

## Flujo operativo

1. El coordinador carga las obligaciones y calcula el neteo.
2. Se congela una versión del acuerdo mediante un hash SHA-256.
3. Las cuatro empresas se identifican y registran sus consentimientos.
4. El coordinador prepara los pagos para firma.
5. A y B firman el mismo cuerpo de transacción.
6. El coordinador envía la transacción.
7. Se verifica el resultado por hash y se descarga la evidencia de la ronda.

El rechazo de un participante bloquea la versión del acuerdo. La recuperación utiliza el hash del intento original para evitar generar nuevos pagos ante una respuesta incierta.

## Arquitectura

| Componente | Tecnología |
|---|---|
| Motor de neteo | TypeScript |
| Interfaz | HTML, CSS y JavaScript |
| Servidor HTTP | Node.js |
| Persistencia | SQLite |
| Integridad del acuerdo | SHA-256 |
| Identificación y consentimiento | SEP-53 |
| Wallet | Varial |
| Liquidación | Stellar clásico |
| Transporte externo | Horizon testnet |

[Arquitectura detallada](doc/arquitectura.md) · [Diagrama de arquitectura](doc/diagrama-arquitectura.md) · [Especificación](spec.md)

## Ejecución local

La ejecución local se mantiene disponible, independiente de la demo hospedada.

### Requisitos

- Node.js 22.13.0 o superior.
- npm.
- Navegador web.
- Varial Wallet 5.53.1 para reproducir el recorrido histórico con la extensión real.
- Conexión a Internet para instalar dependencias y operar en testnet.

### Instalación

```bash
git clone https://github.com/Linder-debug/CuyNexo.git
cd CuyNexo
npm ci --ignore-scripts --no-audit --no-fund
```

### Modo simulación

```bash
npm run p0:web
```

Abrir: http://127.0.0.1:8765

El transporte simulado no envía transacciones a Stellar.

### Modo Stellar testnet

Linux y macOS:

```bash
CUYNEXO_TRANSPORT=testnet npm run p0:web
```

Windows PowerShell:

```powershell
$env:CUYNEXO_TRANSPORT = "testnet"
npm run p0:web
```

Abrir: http://127.0.0.1:8765

Utilizar cuatro cuentas desechables de Varial Wallet en testnet y un perfil independiente para el coordinador. Las cuentas deben estar activadas y disponer de XLM de prueba antes de preparar la transacción.

El código de acceso del coordinador se genera en el servidor y se muestra en la terminal privada.

[Procedimiento completo de ejecución por roles](doc/reproduccion-p1.md)

## Aplicación desplegada

URL de demo: <https://cuynexo-stellar.onrender.com> (Render Free, Stellar testnet, datos sintéticos; la primera carga puede tardar cerca de un minuto).

D1 habilita el hospedaje HTTPS en Render Free, con un solo proceso y una ronda compartida. Configuración del Web Service Node:

- Build Command: `npm ci --include=dev --ignore-scripts --no-audit --no-fund`
- Start Command: `npm start`
- `NODE_VERSION=22` (comprobar que Render resuelva una versión 22.x actualizada, al menos 22.13.0).
- `CUYNEXO_PUBLIC_ORIGIN`: origen HTTPS exacto asignado por Render, sin barra final.
- `PORT=10000` (o el puerto proporcionado por Render).
- `CUYNEXO_COORDINATOR_CODE`: secreto aleatorio de 32 bytes en hexadecimal minúsculo; configurar únicamente en Render y no publicar.
- `CUYNEXO_TRANSPORT=testnet` para la demo de testnet; si se omite, el transporte es simulado.
- No configurar `CUYNEXO_SIM` para la demo pública. Usar la comprobación TCP predeterminada, sin ruta HTTP personalizada.

El código de coordinador se consume una vez por proceso. No se imprime ni se regenera en modo hospedado; para reingresar tras perder la sesión, el operador debe rotar el secreto y reiniciar el servicio. Un reinicio puede reactivar el secreto anterior si no se rota.

Render Free puede suspenderse tras 15 minutos sin tráfico y su disco es efímero. Pueden perderse sesiones, acuerdos e intentos SQLite; las transacciones ya registradas en Stellar testnet no se deshacen. Ante un intento incierto y pérdida del diario, no repetir la ronda ni reenviar pagos: consultar Horizon y conservar la evidencia antes de cualquier nueva operación. Usar exclusivamente cuentas desechables, activos de prueba y datos sintéticos. No es un servicio multiempresa aislado ni de producción.

La evidencia W02 corresponde a una ejecución local histórica, no al hospedaje. D1 requiere verificar el recorrido completo en la URL pública antes de atribuirle una ejecución exitosa.

## Evidencia en Stellar testnet

### W02: ejecución con Varial Wallet real

Fecha: 27 de noviembre de 2026.

| Indicador | Resultado registrado |
|---|---|
| Conexiones de empresas | 4/4 |
| Firmas de identificación | 4/4 |
| Firmas de consentimiento | 4/4 |
| Firmas de transacción | 2/2 |
| Transacciones enviadas | 1 |
| Pagos aplicados | 3 |
| Volumen liquidado | 60 XLM de prueba |
| Comisión | 0.00003 XLM |
| Ledger | 5958983 |

Hash de transacción:

```text
83667c2f095812522f00876bb0f752f15ee2164dbefaa847dd9e54e2b2a29fee
```

[Consultar transacción en Horizon testnet](https://horizon-testnet.stellar.org/transactions/83667c2f095812522f00876bb0f752f15ee2164dbefaa847dd9e54e2b2a29fee)

### Direcciones públicas de prueba W02

| Empresa | Dirección pública |
|---|---|
| A | GBF5QMC24TNA6A4BQL3JVLJFYBVXJG2A6DR2R6534THSQBXL3GJ73O7K |
| B | GBKWO4R7XZN7NUCAVTOGLKN4H7335VYNSCC3CHE7UBKJYN233INTTJAB |
| C | GAJKVCFDNKBHNMAKMCM6XPNWAPMG7TBTWFIKQFS6BUHPAF2FCLPDVDFX |
| D | GAXXIV3CHBDVJGJDFSIIT2PAD6CLU4LPWNMDFGFPB2FIZGBMAZMC4IL3 |

### Capturas

Coordinador antes de enviar:

![Coordinador antes de enviar](doc/evidencia-web-wallet/w02/06-antes-de-enviar.png)

Resultado confirmado:

![Resultado confirmado](doc/evidencia-web-wallet/w02/07-resultado-coordinador.png)

Las capturas corresponden a la ejecución histórica W02, anterior a los ajustes visuales B1.

### Evidencias adicionales

- B01: tres pagos aplicados correctamente.
- B02: fallo de una operación sin aplicación de los pagos.
- B04: recuperación por hash mediante script en testnet.
- W01 y W02: registro completo de ejecución con Varial ([detalle](doc/evidencia-web-wallet/README.md)).

Las transacciones y cuentas de testnet pueden dejar de estar disponibles cuando la red de pruebas se reinicia. El repositorio conserva la evidencia histórica.

## Pruebas automatizadas

```bash
npm test
```

| Referencia | Pruebas locales |
|---|---|
| W02, 27 de noviembre | 71/71 |
| B1, 30 de noviembre | 72/72 |
| P1, 1 de diciembre, commit e7fec66 | 75/75 |

La comparación visual anterior y posterior a B1 quedó verificada en simulación, con los límites descritos en el expediente P1.

[Reproducción local](doc/reproduccion-p1.md)

## Alcance y limitaciones

- Prototipo funcional con ejecución local verificada históricamente; hospedaje D1 desplegado en Render Free y verificado a nivel de servicio (HTTP 200, aviso de datos sintéticos, rechazo de Host/Origin externo). El recorrido completo con Varial sobre la URL pública aún no tiene verificación independiente.
- Datos sintéticos y activos de prueba.
- Sin fondos reales; el hospedaje es exclusivamente una demo de prueba.
- Sin demanda comercial ni ahorro monetario validados.
- W02 acredita el camino exitoso en escritorio con Varial real.
- W02 utilizó el servidor iniciado mediante un guion de prueba.
- La recuperación desde la interfaz con Varial real en testnet continúa sin verificar.
- Las pruebas automáticas en simulación no equivalen a nuevas ejecuciones en testnet.
- La solución no está certificada para producción.

## Integrantes y declaración de uso de IA

- Único integrante actual: Linder López Rivera (Linder-debug).
- Aporte histórico: Gonzalo López (Gonza) propuso evaluar Rust con Python durante la discusión inicial del stack.
- Se utilizó inteligencia artificial para apoyar la planificación, documentación, implementación y revisión técnica, según el [registro de decisiones](decisions.md).
- La inicialización del proyecto se realizó sin incorporar código propio previo.
- Las dependencias de terceros están declaradas en `package.json`.
- Licencia del proyecto: pendiente de definir. La publicación del repositorio no concede por sí sola una licencia abierta.

## Entrega

Stellar Codember Perú 2026.

- [Repositorio del proyecto](https://github.com/Linder-debug/CuyNexo)
- [Video final de demostración](https://youtu.be/tRwIG-nSGuw)
- [Documentación técnica](doc/README.md)
