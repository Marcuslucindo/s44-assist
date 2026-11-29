import { addKiwifySalesCount, checkKiwify, handleKiwify, type KiwifyEnv } from './kiwify';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { empty, modules, publicDeck, validate, type Item, type Kind, type PublicDeck } from '../src/model';
import { liveHtml } from '../src/live';

interface Env extends KiwifyEnv {
  DB: D1Database;
  ASSETS: Fetcher;
  APP_MODE: 'demo' | 'private';
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
}

const keysets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();
async function authorized(request:Request, env:Env) {
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  const team = env.ACCESS_TEAM_DOMAIN;
  if (!token || !team || !/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team) || !env.ACCESS_AUD) return false;
  const issuer = 'https://'+team;
  let keys = keysets.get(issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(issuer+'/cdn-cgi/access/certs'));
    keysets.set(issuer, keys);
  }
  try {
    const {payload} = await jwtVerify(token, keys, {issuer, audience:env.ACCESS_AUD, algorithms:['RS256'], requiredClaims:['exp','sub']});
    return typeof payload.sub === 'string' && !!payload.sub;
  } catch { return false; }
}
const json = (data:unknown,status=200) => Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const clientTable = (kind:Kind) => kind === 'clients';
const contentSecurity = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; form-action 'none'";

export default {
  async fetch(request:Request,env:Env):Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/integrations/kiwify' && env.APP_MODE === 'private') return handleKiwify(request, env);
    const share = path.match(/^\/live\/([a-f0-9-]{36})$/);
    if (share && request.method === 'GET') {
      const row = await env.DB.prepare('SELECT payload FROM shares WHERE token = ?').bind(share[1]).first<{payload:string}>();
      if (!row) return new Response('Apresentação indisponível.', {status:404});
      return new Response(liveHtml(JSON.parse(row.payload) as PublicDeck), {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':contentSecurity,'X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}});
    }
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);
    if (path === '/api/session' && request.method === 'GET') return json({mode:env.APP_MODE === 'demo' ? 'demo' : 'private',authenticated:env.APP_MODE !== 'demo' && await authorized(request,env)});
    if (env.APP_MODE === 'demo' || !await authorized(request, env)) return json({error:'Acesso restrito.'},401);
    if (request.method !== 'GET' && request.headers.get('Origin') !== url.origin) return json({error:'Origem inválida.'},403);

    try {
      if (path === '/api/kiwify/status' && request.method === 'GET') {
        try { return json(await checkKiwify(env)); } catch (error) { return json({error:error instanceof Error && error.message.includes('Kiwify') ? error.message : 'Não foi possível consultar a Kiwify.'},502); }
      }
      if (path === '/api/data' && request.method === 'GET') {
        const [clients, records] = await env.DB.batch<{kind?:Kind;data:string}>([
          env.DB.prepare('SELECT data FROM clients ORDER BY updated_at DESC,id'),
          env.DB.prepare('SELECT kind,data FROM records ORDER BY updated_at DESC,id'),
        ]);
        const data = empty();
        data.clients = clients.results.map(row=>JSON.parse(row.data));
        for (const row of records.results) if (row.kind && Object.hasOwn(data,row.kind)) data[row.kind].push(JSON.parse(row.data));
        await addKiwifySalesCount(env.DB, data.products);
        return json(data);
      }

      const match = path.match(/^\/api\/records\/([a-z]+)(?:\/([a-z0-9-]{1,64}))?$/);
      if (match && Object.hasOwn(modules,match[1])) {
        const kind = match[1] as Kind, id = match[2];
        if (request.method === 'PUT' && id) {
          const size = Number(request.headers.get('Content-Length'));
          if (size > 16000) return json({error:'Registro muito grande.'},413);
          const body = await request.text();
          if (body.length > 16000) return json({error:'Registro muito grande.'},413);
          let item:Item;
          try { item=validate(kind,JSON.parse(body)); }
          catch (error) { return json({error:error instanceof Error ? error.message : 'Registro inválido.'},400); }
          if (item.id !== id) return json({error:'Identificador divergente.'},400);
          if (item.clientId && !await env.DB.prepare('SELECT id FROM clients WHERE id=?').bind(item.clientId).first()) return json({error:'Cliente indisponível.'},409);
          const encoded=JSON.stringify(item);
          if (clientTable(kind)) await env.DB.prepare('INSERT INTO clients(id,data) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,updated_at=CURRENT_TIMESTAMP').bind(id,encoded).run();
          else await env.DB.prepare('INSERT INTO records(kind,id,client_id,data) VALUES(?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET client_id=excluded.client_id,data=excluded.data,updated_at=CURRENT_TIMESTAMP').bind(kind,id,item.clientId || null,encoded).run();
          return json(item);
        }
        if (request.method === 'DELETE' && id) {
          if (clientTable(kind)) {
            if (await env.DB.prepare('SELECT 1 FROM records WHERE client_id=? LIMIT 1').bind(id).first()) return json({error:'Remova ou transfira os registros vinculados antes de excluir o cliente.'},409);
            await env.DB.prepare('DELETE FROM clients WHERE id=?').bind(id).run();
          } else if (kind === 'decks') await env.DB.batch([
            env.DB.prepare('DELETE FROM shares WHERE deck_id=?').bind(id),
            env.DB.prepare("DELETE FROM records WHERE kind='decks' AND id=?").bind(id),
          ]);
          else await env.DB.prepare('DELETE FROM records WHERE kind=? AND id=?').bind(kind,id).run();
          return json({ok:true});
        }
      }

      const publication = path.match(/^\/api\/shares\/([a-z0-9-]{1,64})$/);
      if (publication && request.method === 'POST') {
        const result = await env.DB.prepare("INSERT INTO shares (token,deck_id,payload) SELECT ?,id,json_object('title',json_extract(data,'$.name'),'client',json_extract(data,'$.publicLabel'),'description',coalesce(nullif(json_extract(data,'$.notes'),''),?)) FROM records WHERE kind='decks' AND id=? ON CONFLICT(deck_id) DO UPDATE SET payload=excluded.payload RETURNING token")
          .bind(crypto.randomUUID(),publicDeck({id:'',name:'',publicLabel:'',notes:''}).description,publication[1]).first<{token:string}>();
        return result ? json({path:'/live/'+result.token}) : json({error:'Apresentação indisponível.'},404);
      }
      if (publication && request.method === 'DELETE') {
        await env.DB.prepare('DELETE FROM shares WHERE deck_id=?').bind(publication[1]).run();
        return json({ok:true});
      }
      return json({error:'Rota indisponível.'},404);
    } catch (error) {
      if (error instanceof Error && error.message.includes('FOREIGN KEY')) return json({error:'O vínculo com o cliente mudou. Atualize e tente novamente.'},409);
      console.error('Falha ao processar operação D1');
      return json({error:'Falha ao processar a operação.'},500);
    }
  }
} satisfies ExportedHandler<Env>;
