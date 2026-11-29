export const stages = ['Prospecção', 'Qualificação', 'Proposta', 'Ganho', 'Perdido'];
export const modules = {
  clients: { label:'Clientes', singular:'cliente', fields:[['name','Empresa'],['contact','Contato'],['email','E-mail','email'],['phone','Telefone','tel'],['sector','Segmento'],['status','Status',['Ativo','Prospect','Inativo']],['notes','Observações','textarea']] },
  history: { label:'Histórico', singular:'interação', fields:[['name','Assunto'],['clientId','Cliente','client'],['date','Data','date'],['notes','Detalhes','textarea']] },
  sales: { label:'Vendas', singular:'oportunidade', fields:[['name','Oportunidade'],['clientId','Cliente','client'],['status','Etapa',stages],['amount','Valor (R$)','number'],['date','Data prevista','date'],['notes','Observações','textarea']] },
  proposals: { label:'Propostas', singular:'proposta', fields:[['name','Título'],['clientId','Cliente','client'],['amount','Investimento (R$)','number'],['date','Validade','date'],['status','Status',['Rascunho','Enviada','Aceita','Recusada']],['notes','Escopo e condições','textarea']] },
  decks: { label:'LiveDeck', singular:'apresentação', fields:[['name','Título público'],['clientId','Cliente','client'],['publicLabel','Nome público do cliente'],['notes','Texto público da apresentação','textarea']] },
  finance: { label:'Financeiro', singular:'lançamento', fields:[['name','Descrição'],['clientId','Cliente (opcional)','client'],['type','Tipo',['Receita','Despesa']],['amount','Valor (R$)','number'],['date','Vencimento','date'],['status','Situação',['Pendente','Liquidado']]] },
  projects: { label:'Projetos', singular:'projeto', fields:[['name','Projeto ou entrega'],['clientId','Cliente','client'],['date','Prazo','date'],['status','Andamento',['Planejado','Em curso','Entregue']],['notes','Tarefas e entregas','textarea']] },
  products: { label:'Produtos digitais', singular:'produto', fields:[['name','Título'],['type','Plataforma',['Kiwify','Hotmart','Outra']],['url','Link de venda','url'],['amount','Preço (R$)','number'],['units','Vendas registradas','integer'],['notes','Observações','textarea']] },
  agenda: { label:'Agenda', singular:'compromisso', fields:[['name','Compromisso'],['clientId','Cliente (opcional)','client'],['date','Data e hora','datetime-local'],['status','Situação',['Agendado','Concluído','Cancelado']],['notes','Descrição','textarea']] },
} satisfies Record<string,{label:string;singular:string;fields:[string,string,(string|string[])?][]}>;
export type Kind = keyof typeof modules;
export type Item = { id:string; name:string; [key:string]:string };
export type Data = Record<Kind,Item[]>;
export const empty = () => Object.fromEntries(Object.keys(modules).map(k=>[k,[]])) as unknown as Data;
export const money = (value:number) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(value);
export const amount = (item:Item) => Number(item.amount || 0);
export function validate(kind:Kind,input:unknown):Item {
  if (!input || typeof input !== 'object') throw new Error('Registro inválido.');
  const source = input as Record<string,unknown>;
  if (typeof source.id !== 'string' || !/^[a-z0-9-]{1,64}$/.test(source.id)) throw new Error('Identificador inválido.');
  const item:Item = { id:source.id, name:'' };
  for (const [key,label,type] of modules[kind].fields) {
    const value = source[key] ?? '';
    if (typeof value !== 'string' || value.length > (type === 'textarea' ? 3000 : 240)) throw new Error('Campo inválido: '+label);
    const trimmed = value.trim();
    const required = key === 'name' || (key === 'clientId' && !['finance','agenda'].includes(kind)) || key === 'publicLabel' || key === 'amount' || Array.isArray(type);
    if (required && !trimmed) throw new Error('Preencha '+label+'.');
    if (trimmed && Array.isArray(type) && !type.includes(trimmed)) throw new Error('Opção inválida: '+label);
    if (trimmed && (type === 'number' || type === 'integer') && (!/^\d+(\.\d{1,2})?$/.test(trimmed) || Number(trimmed)>1e9 || (type === 'integer' && !/^\d+$/.test(trimmed)))) throw new Error('Número inválido: '+label);
    if (trimmed && type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) throw new Error('Data inválida.');
    if (trimmed && type === 'datetime-local' && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) throw new Error('Data e hora inválidas.');
    if (trimmed && type === 'url' && !/^https:\/\//i.test(trimmed)) throw new Error('Use um endereço HTTPS.');
    item[key]=trimmed;
  }
  return item;
}
export function publicDeck(item:Item) {
  return { title:item.name, client:item.publicLabel, description:item.notes || 'Uma proposta de evolução digital sob medida.' };
}
export type PublicDeck = ReturnType<typeof publicDeck>;
