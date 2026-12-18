import {test} from 'node:test';
import assert from 'node:assert/strict';
import api from '../api/nutrition.js';

const origin='https://example.github.io',key='x'.repeat(43);
process.env.CREASE_ALLOWED_ORIGINS=origin;
process.env.CREASE_SCAN_KEY=key;
process.env.OPENAI_API_KEY='test-never-real';
delete process.env.CREASE_NUTRITION_MODEL;
const createRequest=(body,headers={},method='POST')=>new Request('https://example.vercel.app/api/nutrition',{
  method,headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer '+key,...headers},
  ...(method==='POST'?{body:typeof body==='string'?body:JSON.stringify(body)}:{})
});
const call=(...args)=>api.fetch(createRequest(...args));
const row={name:'Rotli',unit:'piece',quantity:2,calories:100,protein:3,carbs:null,fat:2};
test('scanner API request handling and mocked provider responses',async t=>{
  await t.test('preflight permits configured origin; blocks other origins',async()=>{
    const ok=await call(null,{},'OPTIONS');
    assert.equal(ok.status,204);
    assert.equal(ok.headers.get('access-control-allow-origin'),origin);
    const bad=await call({action:'ping'},{Origin:'https://evil.invalid'});
    assert.equal(bad.status,403);
    assert.equal(bad.headers.get('access-control-allow-origin'),null);
  });
  await t.test('access key validation',async()=>{
    assert.equal((await call({action:'ping'},{Authorization:'Bearer '+'a'.repeat(43)})).status,401);
    assert.equal((await call({action:'ping'},{Authorization:''})).status,401);
    const good=await call({action:'ping'});
    assert.deepEqual(await good.json(),{ok:true,photoConfigured:true});
    assert.equal(good.headers.get('cache-control'),'no-store');
    delete process.env.OPENAI_API_KEY;
    assert.deepEqual(await (await call({action:'ping'})).json(),{ok:true,photoConfigured:false});
    process.env.OPENAI_API_KEY='test-never-real';
  });
  await t.test('invalid request bodies are rejected',async()=>{
    assert.equal((await call('not json')).status,400);
    assert.equal((await call({action:'food-barcode',barcode:'../not-a-barcode'})).status,400);
    assert.equal((await call({action:'food-photo',mode:'meal',image:'data:image/jpeg;base64,MTIzNA=='})).status,400);
    assert.equal((await call({action:'food-photo',mode:'meal',image:'data:image/jpeg;base64,'+'A'.repeat(1500000)})).status,413);
    assert.equal((await call({action:'push',snapshot:{}})).status,400);
  });
  await t.test('photo lookup passes bounded request and returns valid editable item',async()=>{
    // Minimal JPEG signature for validation; upstream image decoding is mocked.
    const image='data:image/jpeg;base64,'+Buffer.from([255,216,255,217]).toString('base64');
    const realFetch=globalThis.fetch;
    try {
      globalThis.fetch=async(url,options)=>{
        assert.equal(url,'https://api.openai.com/v1/responses');
        assert.equal(options.headers.Authorization,'Bearer test-never-real');
        const payload=JSON.parse(options.body);
        assert.equal(payload.store,false);
        assert.equal(payload.input[0].content[1].image_url,image);
        assert.equal(payload.text.format.strict,true);
        return Response.json({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({items:[row,{...row,quantity:0}],note:'Oil amount uncertain.'})}]}]});
      };
      const response=await call({action:'food-photo',mode:'meal',notes:'2 rotli',image});
      assert.equal(response.status,200);
      const result=await response.json();
      assert.deepEqual(result.items,[row]);
      assert.match(result.note,/AI estimate/);
      globalThis.fetch=async()=>Response.json({}, {status:429});
      assert.equal((await call({action:'food-photo',mode:'meal',image})).status,429);
    }finally{globalThis.fetch=realFetch;}
  });
  await t.test('barcode works without OpenAI key and handles missing nutrients',async()=>{
    const realFetch=globalThis.fetch;
    const oldKey=process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    try {
      globalThis.fetch=async(url)=>{
        assert.equal(url.hostname,'world.openfoodfacts.org');
        assert.equal(url.pathname,'/api/v2/product/0123456789012');
        return Response.json({product:{product_name:'Snack',serving_size:'30 g',nutriments:{'energy-kcal_serving':150,proteins_serving:5}}});
      };
      const response=await call({action:'food-barcode',barcode:'0123456789012'});
      assert.equal(response.status,200);
      assert.deepEqual((await response.json()).items[0],{name:'Snack',unit:'30 g',quantity:1,calories:150,protein:5,carbs:null,fat:null});
      globalThis.fetch=async()=>Response.json({});
      assert.equal((await call({action:'food-barcode',barcode:'0123456789012'})).status,404);
    }finally{process.env.OPENAI_API_KEY=oldKey;globalThis.fetch=realFetch;}
  });
});
