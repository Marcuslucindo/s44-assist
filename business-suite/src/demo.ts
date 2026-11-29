import { empty, type Item } from './model';

const clients:Item[] = [
  {id:'c1',name:'Aurora Studio',contact:'Camila Torres',email:'camila@example.test',sector:'Design e arquitetura',status:'Ativo'},
  {id:'c2',name:'Norte Digital',contact:'Lucas Mota',email:'lucas@example.test',sector:'Marketing',status:'Prospect'},
  {id:'c3',name:'Café Horizonte',contact:'Marina Alves',email:'marina@example.test',sector:'Alimentação',status:'Ativo'},
  {id:'c4',name:'Atlas Educação',contact:'Rafael Lima',email:'rafael@example.test',sector:'Educação',status:'Prospect'},
  {id:'c5',name:'Verde Vivo',contact:'Lívia Costa',email:'livia@example.test',sector:'Varejo',status:'Ativo'},
];
const date = (offset:number) => {
  const value = new Date();
  value.setDate(value.getDate()+offset);
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza'}).format(value);
};
const sales:Item[] = [
  {id:'s1',name:'Portal institucional',clientId:'c1',status:'Proposta',amount:'18500',date:date(8)},
  {id:'s2',name:'Automação de atendimento',clientId:'c2',status:'Qualificação',amount:'12000',date:date(15)},
  {id:'s3',name:'Loja virtual',clientId:'c3',status:'Ganho',amount:'14600',date:date(-3)},
  {id:'s4',name:'Plataforma de cursos',clientId:'c4',status:'Prospecção',amount:'22500',date:date(20)},
  {id:'s5',name:'Identidade e presença digital',clientId:'c5',status:'Ganho',amount:'8400',date:date(-7)},
  {id:'s6',name:'Catálogo de serviços',clientId:'c3',status:'Proposta',amount:'6500',date:date(5)},
];
export const demo = {
  ...empty(), clients, sales,
  proposals:[{id:'p1',name:'Portal institucional',clientId:'c1',status:'Enviada',amount:'18500',date:date(15),notes:'Design responsivo, desenvolvimento, publicação e treinamento.'}],
  decks:[{id:'d1',name:'Uma nova presença digital',clientId:'c1',publicLabel:'Aurora Studio',notes:'Uma experiência digital que apresenta seus projetos e facilita o primeiro contato com novos clientes.'}],
  finance:Array.from({length:6},(_,i)=>{
    const month = new Date(date(0)+'T12:00:00-03:00');
    month.setUTCDate(1);
    month.setUTCMonth(month.getUTCMonth()-5+i);
    return {id:'f'+i,name:'Serviços digitais',clientId:clients[i%5].id,type:'Receita',status:'Liquidado',amount:String([9200,13500,11800,18600,15700,23000][i]),date:month.toISOString().slice(0,10)};
  }),
  projects:[{id:'j1',name:'Loja virtual',clientId:'c3',status:'Em curso',date:date(14),notes:'Catálogo, checkout e publicação.'}],
  agenda:[{id:'a1',name:'Reunião de apresentação',clientId:'c1',status:'Agendado',date:date(2)+'T14:00'}],
  products:[{id:'e1',name:'Guia de presença digital',type:'Kiwify',amount:'49',units:'12'}],
  history:[{id:'h1',name:'Briefing inicial',clientId:'c1',date:date(-2),notes:'Cliente solicitou uma área para apresentar projetos.'}],
};
