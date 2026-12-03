// HTTP boundary configuration only; never derives trusted origin from requests.
export function validateHosted(publicOrigin, coordinatorCode) {
  let url;
  try { url = new URL(publicOrigin); } catch { throw Error('CUYNEXO_PUBLIC_ORIGIN inválido'); }
  if (url.protocol !== 'https:' || url.origin !== publicOrigin || url.port || !/^[a-z0-9-]+\.onrender\.com$/.test(url.hostname)) {
    throw Error('CUYNEXO_PUBLIC_ORIGIN debe ser un origen HTTPS canónico de Render, sin barra final');
  }
  if (typeof coordinatorCode !== 'string' || !/^[a-f0-9]{64}$/.test(coordinatorCode)) {
    throw Error('CUYNEXO_COORDINATOR_CODE debe contener 64 caracteres hexadecimales minúsculos aleatorios');
  }
  return {publicOrigin, coordinatorCode};
}

export function hostingConfig(env, isTTY) {
  if (env.CUYNEXO_PUBLIC_ORIGIN === undefined) {
    if (!isTTY) throw Error('Inicia desde una terminal privada sin redirigir la salida');
    return {host:'127.0.0.1',port:8765,hosting:undefined};
  }
  const hosting = validateHosted(env.CUYNEXO_PUBLIC_ORIGIN, env.CUYNEXO_COORDINATOR_CODE);
  if (!/^[0-9]{1,5}$/.test(env.PORT ?? '') || Number(env.PORT)<1 || Number(env.PORT)>65535) throw Error('PORT inválido');
  return {host:'0.0.0.0',port:Number(env.PORT),hosting};
}
