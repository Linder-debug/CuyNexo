import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Keypair } from '@stellar/stellar-sdk/base';
import { application } from '../scripts/operative-web.mjs';
const publicOrigin='https://cuynexo-demo.onrender.com', coordinatorCode='a'.repeat(64);
const fixture=JSON.parse(readFileSync(new URL('../fixtures/cuatro-empresas.json',import.meta.url)));
async function lab(t,mode='success',hosted=true){
  const dir=mkdtempSync(join(tmpdir(),'cuynexo-d1-'));
  const app=application(join(dir,'db.sqlite'),Date.now,mode,()=>{throw Error('No consultar Horizon en D1 HTTP');},undefined,hosted?{publicOrigin,coordinatorCode}:undefined);
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>app.server.close(resolve));rmSync(dir,{recursive:true,force:true});});
  const origin=hosted?publicOrigin:'http://127.0.0.1:'+app.server.address().port;
  const host=new URL(origin).host;
  function request(path,{method='GET',headers={},data}={}){
    return new Promise((resolve,reject)=>{
      const req=http.request({hostname:'127.0.0.1',port:app.server.address().port,path,method,headers:{Host:host,...headers}},res=>{
        const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks).toString()}));res.on('error',reject);
      });req.on('error',reject);req.end(data===undefined?undefined:JSON.stringify(data));
    });
  }
  const post=(path,data,headers={})=>request(path,{method:'POST',data,headers:{Origin:origin,'Content-Type':'application/json',...headers}});
  return {app,origin,request,post};
}
test('D1 HTTP: Host y Origin canónicos, proxy no confiable, cabeceras y secreto único',async t=>{
  const {app,request,post}=await lab(t);
  assert.equal(app.code,undefined);
  assert.equal((await request('/',{headers:{Host:'evil.example','X-Forwarded-Host':new URL(publicOrigin).host}})).status,400);
  assert.equal((await request('/',{headers:{Origin:'https://evil.example'}})).status,400);
  assert.equal((await post('/admin',{code:coordinatorCode},{Origin:'https://evil.example'})).status,400);
  assert.equal((await post('/admin',{code:coordinatorCode},{Origin:''})).status,400);
  const html=await request('/');assert.equal(html.status,200);
  assert.match(html.body,/Demo hospedada en simulación/);assert.ok(!html.body.includes(coordinatorCode));
  assert.match(html.headers['content-security-policy'],/connect-src 'self'/);
  assert.equal(html.headers['x-content-type-options'],'nosniff');
  assert.equal((await post('/admin',{code:'b'.repeat(64)})).status,400);
  const login=await post('/admin',{code:coordinatorCode});assert.equal(login.status,200);
  const cookie=login.headers['set-cookie'][0];assert.match(cookie,/; Secure(?:;|$)/);assert.match(cookie,/HttpOnly/);assert.match(cookie,/SameSite=Strict/);
  assert.equal((await post('/admin',{code:coordinatorCode})).status,400);
  assert.equal((await post('/state',{}, {Cookie:cookie.split(';')[0]})).status,200);
});
test('D1 HTTP: origen HTTPS incluido en desafío de sesión',async t=>{
  const {app,post}=await lab(t);
  const accounts=Object.fromEntries(fixture.participants.map(id=>[id,Keypair.random().publicKey()]));
  app.service.freeze({...fixture,accounts,consentBy:Date.now()+10000,transactionSourceId:fixture.participants[0]},null);
  const r=await post('/challenge',{id:fixture.participants[0],address:accounts[fixture.participants[0]]});assert.equal(r.status,200);
  const message=JSON.parse(JSON.parse(r.body).message);assert.equal(message.origin,publicOrigin);assert.equal(message.purpose,'cuynexo-session-v1');
});
test('D1 HTTP: hospedado testnet muestra aviso sin consultar Horizon',async t=>{
  const {request}=await lab(t,'testnet');const r=await request('/');assert.equal(r.status,200);assert.match(r.body,/Demo en testnet, datos sintéticos, puede reiniciarse/);assert.match(r.body,/Stellar TESTNET/);
});
test('D1 HTTP: local conserva cookie y rechazo POST ajeno, sin aviso hospedado',async t=>{
  const {app,request,post}=await lab(t,'success',false);const html=await request('/');assert.equal(html.status,200);assert.doesNotMatch(html.body,/Demo hospedada|Demo en testnet, datos sintéticos/);
  assert.equal((await post('/admin',{code:app.code},{Origin:'https://evil.example'})).status,400);
  const r=await post('/admin',{code:app.code});assert.equal(r.status,200);assert.doesNotMatch(r.headers['set-cookie'][0],/; Secure/);
});
