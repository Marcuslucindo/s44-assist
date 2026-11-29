import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { modules, empty, publicDeck, validate } from '../src/model.ts';
import { liveHtml } from '../src/live.ts';

test('CRM e módulos usam o mesmo identificador de cliente no D1', () => {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(readFileSync(new URL('../migrations/0001_initial.sql', import.meta.url),'utf8'));
    const client=validate('clients',{id:'c1',name:'Aurora',status:'Ativo'});
    db.prepare('INSERT INTO clients(id,data) VALUES (?,?)').run(client.id,JSON.stringify(client));
    const deal=validate('sales',{id:'s1',name:'Portal',clientId:client.id,status:'Proposta',amount:'1000.25'});
    const insert=db.prepare('INSERT INTO records(kind,id,client_id,data) VALUES (?,?,?,?)');
    insert.run('sales',deal.id,deal.clientId,JSON.stringify(deal));
    assert.throws(()=>insert.run('sales','s2','nao-existe','{}'),/FOREIGN KEY/);
    assert.throws(()=>db.prepare('DELETE FROM clients WHERE id=?').run(client.id),/FOREIGN KEY/);
    assert.equal(db.prepare('SELECT client_id FROM records').get().client_id,client.id);
  } finally { db.close(); }
});

test('valida etapas, valores e vínculos e descarta campos desconhecidos', () => {
  const base={id:'s1',name:'Projeto',clientId:'c1',status:'Proposta',amount:'1000'};
  assert.equal(validate('sales',{...base,status:'Ganho',secret:'privado'}).status,'Ganho');
  assert.ok(!Object.hasOwn(validate('sales',{...base,secret:'privado'}),'secret'));
  assert.throws(()=>validate('sales',{...base,status:'Etapa inválida'}),/Opção inválida/);
  assert.throws(()=>validate('sales',{...base,amount:'-1'}),/Número inválido/);
  assert.throws(()=>validate('sales',{...base,clientId:''}),/Preencha Cliente/);
  assert.deepEqual(Object.keys(empty()),Object.keys(modules));
});

test('LiveDeck usa campos públicos, escapa HTML e inclui simulação independente', () => {
  const deck=publicDeck({id:'d1',name:'<script>ataque</script>',publicLabel:'Aurora',notes:'Texto de divulgação',clientId:'c1',amount:'879123',email:'privado@example.test'});
  assert.deepEqual(Object.keys(deck),['title','client','description']);
  const html=liveHtml(deck);
  assert.ok(html.includes('&lt;script&gt;ataque&lt;/script&gt;'));
  assert.ok(!html.includes('privado@example.test'));
  assert.ok(!html.includes('879123'));
  assert.ok(html.includes('h*p*4'));
  assert.ok(html.includes('ArrowRight'));
  assert.ok(!html.includes('src="http'));
});
