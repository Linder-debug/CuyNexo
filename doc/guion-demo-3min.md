# Guion de demo de 3 minutos

Este guion recorre la web operativa de CuyNexo con el ejemplo sintético del plan v0.3. Usa solo lo que el repositorio ya documenta: [README](../README.md), [procedimiento por rol](varial-horizon.md) y [arquitectura](arquitectura.md). Los datos son sintéticos y no hay fondos reales.

## Problema, usuario y valor

**Problema.** Cuando varias pequeñas empresas se deben entre sí, liquidar cada deuda por separado exige más transferencias y mayor volumen de pagos.

**Usuario.** Un grupo de 3 a 8 empresas con deudas cruzadas, y la persona que coordina la ronda entre ellas.

**Propuesta.** Calcular los saldos netos de la ronda, mostrarlos a cada empresa y liquidar solo el resultado en Stellar testnet, con el consentimiento y la firma de quienes pagan.

**Qué se demuestra.** En el ejemplo del plan, el volumen bruto baja de 320 a 60 unidades (81,25 %). Esa cifra es una propiedad del ejemplo sintético. No es ahorro validado ni un resultado on-chain. La reducción viene del neteo, no de blockchain. Lo que se muestra de Stellar es una liquidación atómica con varios pagadores.

## Antes de grabar

- Instalar las dependencias fijadas con `npm ci --ignore-scripts --no-audit --no-fund`.
- Iniciar con `npm run p0:web` y abrir http://127.0.0.1:8765. La pantalla debe decir "Simulación local". Para el modo testnet se usa `CUYNEXO_TRANSPORT=testnet npm run p0:web` y debe decir **Stellar TESTNET**.
- Sin captura de semillas, contraseñas ni código de sesión del coordinador.

## Minuto 0:00 a 0:30. El problema

Mostrar las deudas cruzadas del ejemplo: A, B, C y D, con un volumen bruto de 320. Decir en una frase que pagar cada deuda por separado multiplica transferencias.

## Minuto 0:30 a 1:15. Neteo y acuerdo

1. El coordinador carga el ejemplo y calcula: 320 pasa a 60.
2. Asigna las empresas A a D a sus direcciones públicas y congela la versión de la propuesta.
3. Cada empresa abre su propia sesión, ve su dirección, la versión y el vencimiento, y acepta. En el caso base son cuatro consentimientos.

## Minuto 1:15 a 2:15. Firmas y envío

1. El coordinador prepara el cuerpo de la transacción: tres pagos (A a C 20, A a D 30, B a D 10 XLM).
2. A y B revisan los pagos y firman por separado el mismo cuerpo. C ve en pantalla que falta la firma de B hasta que B firma.
3. Solo el coordinador envía. En modo testnet el envío va a Horizon testnet. En modo simulación se queda local.

## Minuto 2:15 a 3:00. Resultado y recuperación

1. Cada empresa ve su resultado. C comprueba que recibe 20 al confirmarse.
2. Si la respuesta se pierde, **Verificar resultado por hash** consulta el mismo intento y no genera un segundo pago (caso B04).
3. **Descargar evidencia de la ronda** genera el JSON saneado.
4. Cerrar con la evidencia archivada: el recorrido W01 con Varial real aplicó cuatro consentimientos, dos firmas y tres pagos en una transacción de testnet ([evidencia](evidencia-web-wallet/README.md)).

## Límites que se dicen en voz alta

- La web usa transporte simulado por defecto.
- Los casos B01 a B04 son corridas históricas de testnet, anteriores a esta web.
- No hay demanda validada ni fondos reales.
- La revisión independiente, la medición con personas y la decisión de entrega siguen pendientes (matriz R01 a R06 en [varial-horizon.md](varial-horizon.md)).
