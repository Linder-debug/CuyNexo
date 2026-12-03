import test from 'node:test';
import assert from 'node:assert/strict';
import { hostingConfig, validateHosted } from '../scripts/hosting.mjs';
const publicOrigin='https://cuynexo-demo.onrender.com', coordinatorCode='a'.repeat(64);
const env={CUYNEXO_PUBLIC_ORIGIN:publicOrigin,CUYNEXO_COORDINATOR_CODE:coordinatorCode,PORT:'10000'};
test('D1: origen HTTPS y puerto configurados sin TTY',()=>{
  assert.deepEqual(hostingConfig(env,false),{host:'0.0.0.0',port:10000,hosting:{publicOrigin,coordinatorCode}});
});
test('D1: configuración inválida falla cerrada',()=>{
  for(const origin of ['', 'http://cuynexo-demo.onrender.com',publicOrigin+'/',publicOrigin+'/path',publicOrigin+'?x=1','https://evil.example','https://user@cuynexo-demo.onrender.com',publicOrigin+':443']) {
    assert.throws(()=>validateHosted(origin,coordinatorCode));
  }
  for(const port of [undefined,'0','65536','-1','12x','']) assert.throws(()=>hostingConfig({...env,PORT:port},false));
  for(const secret of [undefined,'abc','A'.repeat(64)]) assert.throws(()=>hostingConfig({...env,CUYNEXO_COORDINATOR_CODE:secret},false));
});
test('D1: local conserva loopback, puerto y requisito TTY',()=>{
  assert.deepEqual(hostingConfig({PORT:'10000'},true),{host:'127.0.0.1',port:8765,hosting:undefined});
  assert.throws(()=>hostingConfig({},false));
});
