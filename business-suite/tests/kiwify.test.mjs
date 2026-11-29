import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { handleKiwify } from '../worker/kiwify.ts';

test('Kiwify verifica assinatura e produto, deduplica venda e retira recebível estornado', async () => {
  const db=new DatabaseSync(':memory:');
  for (const migration of ['0001_initial.sql','0002_kiwify.sql']) db.exec(readFileSync(new URL('../migrations/'+migration,import.meta.url),'utf8'));
  const env={
    KIWIFY_WEBHOOK_TOKEN:'test-token-that-is-long-enough',
    KIWIFY_PRODUCT_ID:'10000000-0000-4000-8000-000000000001',
    KIWIFY_CLIENT_ID:'example',KIWIFY_CLIENT_SECRET:'example',KIWIFY_ACCOUNT_ID:'example',
    DB:{
      prepare(sql){return {bind(...args){return ()=>db.prepare(sql).run(...args);}};},
      async batch(commands){db.exec('BEGIN');try{for(const command of commands)command();db.exec('COMMIT');}catch(err){db.exec('ROLLBACK');throw err;}},
    },
  };
  const id='a0000000-0000-4000-8000-000000000001';
  let sale={id,product:{id:env.KIWIFY_PRODUCT_ID},status:'paid',currency:'BRL',net_amount:3500,approved_date:'2026-11-29T15:00:00Z',updated_at:'2026-11-29T15:01:00Z'};
  const original=globalThis.fetch;
  let requests=0;
  globalThis.fetch=async url=>{
    requests++;
    if(url.endsWith('/oauth/token'))return Response.json({access_token:'fake'});
    assert.ok(url.endsWith('/sales/'+id));
    return Response.json(sale);
  };
  const event=(type='order_approved',valid=true)=>{
    const body=JSON.stringify({order_id:id,webhook_event_type:type,Customer:{email:'private@example.test'}});
    const signature=valid?createHmac('sha1',env.KIWIFY_WEBHOOK_TOKEN).update(body).digest('hex'):'0'.repeat(40);
    return handleKiwify(new Request('https://test.example/integrations/kiwify?signature='+signature,{method:'POST',body,headers:{'Content-Type':'application/json'}}),env);
  };
  try{
    assert.equal((await event('order_approved',false)).status,401);
    assert.equal(requests,0);
    const product=sale.product;
    sale={...sale,product:{id:'different'}};
    assert.equal((await event()).status,204);
    assert.equal(db.prepare('SELECT count(*) AS n FROM records').get().n,0);
    sale={...sale,product};
    assert.equal((await event()).status,204);
    assert.equal((await event()).status,204);
    const inserted=db.prepare('SELECT data FROM records').all();
    assert.equal(inserted.length,1);
    assert.equal(JSON.parse(inserted[0].data).amount,'35.00');
    assert.equal(JSON.parse(inserted[0].data).status,'Pendente');
    assert.ok(!inserted[0].data.includes('private@example.test'));
    sale={...sale,status:'refunded',updated_at:'2026-11-30T15:00:00Z'};
    assert.equal((await event('order_refunded')).status,204);
    assert.equal(db.prepare('SELECT count(*) AS n FROM records').get().n,0);
    sale={...sale,status:'paid',updated_at:'2026-11-29T15:01:00Z'};
    assert.equal((await event()).status,204);
    assert.equal(db.prepare('SELECT count(*) AS n FROM records').get().n,0);
  } finally {globalThis.fetch=original;db.close();}
});
