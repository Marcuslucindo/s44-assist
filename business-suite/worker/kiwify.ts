const api = 'https://public-api.kiwify.com/v1';
const localBook = 'negocio-inteligente-s44-assist';
const orderId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const eventTypes: ReadonlySet<string> = new Set(['order_approved','order_refunded','chargeback']);

export interface KiwifyEnv {
  DB: D1Database;
  KIWIFY_CLIENT_ID?: string;
  KIWIFY_CLIENT_SECRET?: string;
  KIWIFY_ACCOUNT_ID?: string;
  KIWIFY_PRODUCT_ID?: string;
  KIWIFY_WEBHOOK_TOKEN?: string;
}

async function request(env:KiwifyEnv, path:string) {
  const clientId=env.KIWIFY_CLIENT_ID?.trim(), clientSecret=env.KIWIFY_CLIENT_SECRET?.trim(), accountId=env.KIWIFY_ACCOUNT_ID?.trim();
  if(!clientId||!clientSecret||!accountId) throw new Error('Credenciais da Kiwify pendentes.');
  if(!/^[!-~]+$/.test(accountId)) throw new Error('Account ID da Kiwify inválido. Copie apenas o valor da conta.');
  let oauth:Response;
  try {
    oauth=await fetch(api+'/oauth/token',{method:'POST',redirect:'manual',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret}).toString()});
  } catch {throw new Error('Falha de conexão com a Kiwify na etapa OAuth.');}
  if(!oauth.ok)throw new Error('A Kiwify recusou a autenticação OAuth (HTTP '+oauth.status+').');
  let token:string|undefined;
  try {token=(await oauth.json<{access_token?:string}>()).access_token;}
  catch {throw new Error('A resposta OAuth da Kiwify não veio em JSON.');}
  if(!token||!/^[!-~]+$/.test(token))throw new Error('A Kiwify não retornou um token OAuth válido.');
  try {
    return await fetch(api+path,{redirect:'manual',signal:AbortSignal.timeout(8000),headers:{Authorization:'Bearer '+token,'x-kiwify-account-id':accountId}});
  } catch {throw new Error('Falha de conexão com a Kiwify na consulta de dados.');}
}

export async function checkKiwify(env:KiwifyEnv) {
  const result=await request(env,'/products?page_size=1');
  if(!result.ok) throw new Error('A Kiwify recusou a consulta de produtos (HTTP '+result.status+').');
  return {connected:true,webhookConfigured:Boolean(env.KIWIFY_WEBHOOK_TOKEN && env.KIWIFY_PRODUCT_ID)};
}

async function readBody(req:Request) {
  const reader=req.body?.getReader();
  if(!reader) return null;
  const raw=new Uint8Array(65536);
  let size=0;
  try {
    for(;;){
      const {done,value}=await reader.read();
      if(done) return raw.slice(0,size);
      if(size+value.length>raw.length){await reader.cancel();return null;}
      raw.set(value,size);size+=value.length;
    }
  } finally {reader.releaseLock();}
}

export async function verifySignature(raw:Uint8Array<ArrayBuffer>, signature:string, secret:string) {
  if(!/^[a-f0-9]{40}$/.test(signature)) return false;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-1'},false,['verify']);
  const bytes=Uint8Array.from(signature.match(/../g)!,pair=>parseInt(pair,16));
  return crypto.subtle.verify('HMAC',key,bytes,raw);
}

export async function handleKiwify(req:Request, env:KiwifyEnv) {
  const reply=(status:number)=>new Response(null,{status,headers:{'Cache-Control':'no-store'}});
  if(req.method!=='POST') return reply(405);
  const {KIWIFY_WEBHOOK_TOKEN,KIWIFY_PRODUCT_ID}=env;
  if(!KIWIFY_WEBHOOK_TOKEN || KIWIFY_WEBHOOK_TOKEN.length<24 || !KIWIFY_PRODUCT_ID || !orderId.test(KIWIFY_PRODUCT_ID)) return reply(503);
  if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return reply(415);
  const raw=await readBody(req);
  if(!raw) return reply(413);
  if(!await verifySignature(raw,new URL(req.url).searchParams.get('signature')||'',KIWIFY_WEBHOOK_TOKEN)) return reply(401);

  let event:{order_id?:string;webhook_event_type?:string};
  try{event=JSON.parse(new TextDecoder().decode(raw));}catch{return reply(400);}
  if(!event || typeof event.order_id!=='string' || !orderId.test(event.order_id)) return reply(400);
  if(!eventTypes.has(event.webhook_event_type||'')) return reply(204);

  try{
    const id=event.order_id.toLowerCase();
    const result=await request(env,'/sales/'+id);
    // Os testes da Kiwify usam pedidos fictícios. Apenas pedidos verificáveis geram dados financeiros.
    if(result.status===404) return reply(204);
    if(!result.ok) return reply(502);
    const sale=await result.json<{id?:string;product?:{id?:string};status?:string;net_amount?:number;currency?:string;approved_date?:string;updated_at?:string}>();
    if(sale.id?.toLowerCase()!==id) return reply(502);
    if(sale.product?.id?.toLowerCase()!==KIWIFY_PRODUCT_ID.toLowerCase() || sale.currency!=='BRL') return reply(204);
    const {status,net_amount,approved_date,updated_at}=sale;
    if(status!=='paid'&&status!=='refunded'&&status!=='chargedback') return reply(409);
    if(!Number.isSafeInteger(net_amount)||Number(net_amount)<0||!updated_at||!Number.isFinite(Date.parse(updated_at))) return reply(502);
    const date=approved_date&&Number.isFinite(Date.parse(approved_date))
      ?new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza'}).format(new Date(approved_date)):'';
    if(status==='paid'&&!date) return reply(502);
    const version=new Date(updated_at).toISOString();
    const ledgerId='kiwify-'+id;
    const ledger=JSON.stringify({id:ledgerId,name:'Kiwify · Negócio Inteligente',clientId:'',type:'Receita',amount:(Number(net_amount)/100).toFixed(2),date,status:'Pendente'});
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO kiwify_orders(id,status,amount_cents,approved_date,updated_at)
        VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,
        amount_cents=excluded.amount_cents,approved_date=excluded.approved_date,updated_at=excluded.updated_at
        WHERE kiwify_orders.updated_at<excluded.updated_at
          OR (kiwify_orders.updated_at=excluded.updated_at AND kiwify_orders.status='paid' AND excluded.status<>'paid')`)
        .bind(id,status,net_amount,date,version),
      env.DB.prepare(`INSERT INTO records(kind,id,data)
        SELECT 'finance',?,? FROM kiwify_orders WHERE id=? AND status='paid' AND updated_at=?
        ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,updated_at=CURRENT_TIMESTAMP
        WHERE json_extract(records.data,'$.status')='Pendente' AND records.data<>excluded.data`)
        .bind(ledgerId,ledger,id,version),
      env.DB.prepare(`DELETE FROM records WHERE kind='finance' AND id=? AND json_extract(data,'$.status')='Pendente'
        AND EXISTS (SELECT 1 FROM kiwify_orders WHERE id=? AND status<>'paid')`).bind(ledgerId,id)
    ]);
    return reply(204);
  } catch { return reply(502); }
}

export async function addKiwifySalesCount(db:D1Database,products:{id:string;units?:string}[]) {
  const item=products.find(p=>p.id===localBook);
  if(!item) return;
  const result=await db.prepare("SELECT count(*) AS total,sum(status='paid') AS paid FROM kiwify_orders").first<{total:number;paid:number}>();
  if(result?.total) item.units=String(result.paid);
}
