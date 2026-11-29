import React, { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, ArrowDown, ArrowUpRight, CalendarDays, ChevronDown, ChevronRight, CircleDollarSign, ClipboardList, FileText, FolderKanban, LayoutDashboard, Menu, Package, PanelTop, Plus, Search, Sparkles, Target, TrendingUp, Users, Wallet, X, Zap } from 'lucide-react';
import { amount, empty, modules, money, publicDeck, stages, validate, type Data, type Item, type Kind, type PublicDeck } from './model';
import { demo } from './demo';
import { liveHtml } from './live';
import './style.css';

type Page = Kind | 'dashboard' | 'ai';
type Mode = 'demo' | 'private';
const icons = {dashboard:LayoutDashboard,clients:Users,sales:FolderKanban,proposals:FileText,decks:PanelTop,finance:Wallet,projects:ClipboardList,products:Package,agenda:CalendarDays,ai:Sparkles,history:Activity};
const groups:{name:string;pages:Page[]}[] = [{name:'COMERCIAL',pages:['dashboard','clients','sales','proposals','decks']},{name:'OPERAÇÃO',pages:['finance','projects','products','agenda','ai']}];
const label = (p:Page) => p==='dashboard'?'Dashboard':p==='ai'?'S44 AI':p==='clients'?'CRM':modules[p].label;
const localKey = 's44-suite-demo-v1';
const demoMode = import.meta.env?.DEV;
const loadDemo = ():Data => { try { return {...demo,...JSON.parse(localStorage.getItem(localKey) || '{}')}; } catch { return demo; } };
const localDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Fortaleza'}).format(new Date());
const fmtDate = (value:string) => value ? value.slice(0,10).split('-').reverse().join('/')+(value.includes('T')?' às '+value.slice(11,16):'') : '—';
const getPage = ():Page => { const key=location.hash.slice(1); return key==='ai'||Object.hasOwn(modules,key)?key as Page:'dashboard'; };
const initials = (name:string) => name.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase();
const tone = (status:string) => ['Ganho','Ativo','Aceita','Liquidado','Entregue','Concluído'].includes(status)?'green':['Perdido','Recusada','Cancelado','Inativo'].includes(status)?'red':['Proposta','Pendente','Prospect','Agendado'].includes(status)?'orange':'blue';

async function api<T>(path:string,init?:RequestInit) {
  const response=await fetch(path,init);
  const payload=await response.json() as {error?:string};
  if (!response.ok) throw new Error(payload.error || 'Não foi possível concluir a operação.');
  return payload as T;
}
function download(blob:Blob,name:string) {
  const url=URL.createObjectURL(blob), link=document.createElement('a');
  link.href=url; link.download=name; link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function Brand() { return <div className="brand"><div className="brand-mark"><Zap size={22} fill="currentColor"/></div><div><strong>S44 <span>Assist</span></strong><small>BUSINESS SUITE</small></div></div>; }
function Status({value}:{value:string}) { return value ? <span className={'status '+tone(value)}>{value}</span> : null; }

function Dashboard({data,go,mode}:{data:Data;go:(p:Page)=>void;mode:Mode}) {
  const [period,setPeriod]=useState(6);
  const [goal,setGoal]=useState(()=>mode==='demo'?Number(localStorage.getItem('s44-demo-goal')||30000):30000);
  const month=localDate.slice(0,7);
  const current=data.finance.filter(r=>r.date?.startsWith(month)&&r.type==='Receita'&&r.status==='Liquidado').reduce((n,r)=>n+amount(r),0);
  const open=data.sales.filter(r=>!['Ganho','Perdido'].includes(r.status));
  const wins=data.sales.filter(r=>r.status==='Ganho').length, losses=data.sales.filter(r=>r.status==='Perdido').length;
  const months=Array.from({length:period},(_,i)=>{
    const d=new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-period+i,1);
    const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
    return {name:new Intl.DateTimeFormat('pt-BR',{month:'short'}).format(d).replace('.',''),value:data.finance.filter(r=>r.date?.startsWith(key)&&r.type==='Receita'&&r.status==='Liquidado').reduce((n,r)=>n+amount(r),0)};
  });
  const max=Math.max(1,...months.map(m=>m.value));
  const percentage=Math.round(current/goal*100);
  const entries:(Item & {kind:'history'|'agenda'|'sales'})[]=[
    ...data.history.map(r=>({...r,kind:'history' as const})),
    ...data.agenda.map(r=>({...r,kind:'agenda' as const})),
    ...data.sales.filter(r=>r.date).map(r=>({...r,kind:'sales' as const})),
  ];
  const activities=entries.sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,4);
  const stats=[
    {title:'Faturamento no mês',value:money(current),detail:'Receitas liquidadas',icon:CircleDollarSign,color:'orange'},
    {title:'Pipeline aberto',value:money(open.reduce((n,r)=>n+amount(r),0)),detail:open.length+' oportunidades em andamento',icon:TrendingUp,color:'blue'},
    {title:'Clientes ativos',value:data.clients.filter(r=>r.status==='Ativo').length,detail:data.clients.length+' empresas cadastradas',icon:Users,color:'green'},
    {title:'Taxa de conversão',value:wins+losses?Math.round(wins/(wins+losses)*100)+'%':'—',detail:wins+' vendas ganhas',icon:Target,color:'purple'}
  ];
  return <><div className="metrics">{stats.map(({title,value,detail,icon:Icon,color})=><article className="panel metric" key={title}><div className="metric-top"><span className={'tile '+color}><Icon size={19}/></span><ArrowUpRight size={15} className="muted"/></div><p>{title}</p><strong>{value}</strong><small>{detail}</small></article>)}</div>
    <div className="dashboard-grid"><article className="panel revenue"><div className="panel-head"><div><h2>Evolução do faturamento</h2><p>Receitas liquidadas por mês</p></div><label className="select-label"><select aria-label="Período do gráfico" value={period} onChange={e=>setPeriod(Number(e.target.value))}><option value={6}>Últimos 6 meses</option><option value={3}>Últimos 3 meses</option></select><ChevronDown size={14}/></label></div>
    <div className="chart"><div className="chart-scale">{[1,.75,.5,.25,0].map(v=><span key={v}>{v===0?'R$ 0':money(max*v).replace(/,00$/,'')}</span>)}</div><div className="chart-body"><div className="gridlines"/>{months.map((m,i)=><div className="column" key={m.name}><button aria-label={m.name+', '+money(m.value)} title={money(m.value)} className={'bar '+(i===months.length-1?'latest':'')} style={{height:Math.max(1,m.value/max*100)+'%'}}><span>{money(m.value)}</span></button><span className="month">{m.name}</span></div>)}</div></div></article>
    <article className="panel pipeline"><div className="panel-head"><div><h2>Funil comercial</h2><p>Oportunidades por etapa</p></div><button className="icon-button" aria-label="Abrir vendas" onClick={()=>go('sales')}><ChevronRight size={20}/></button></div><div className="funnel">{stages.map((s,i)=>{ const count=data.sales.filter(r=>r.status===s).length; return <div key={s}><div><span>{s}</span><strong>{count}</strong></div><progress className={'stage-'+i} value={count} max={Math.max(1,...stages.map(stage=>data.sales.filter(r=>r.status===stage).length))}/></div>; })}</div></article></div>
    <div className="dashboard-grid"><article className="panel activity"><div className="panel-head"><div><h2>Atividades</h2><p>Interações, compromissos e oportunidades</p></div><button className="text-button" onClick={()=>go('agenda')}>Ver agenda <ChevronRight size={15}/></button></div>{activities.length?activities.map(r=>{const Icon=icons[r.kind]; return <button key={r.kind+r.id} className="activity-row" onClick={()=>go(r.kind)}><span className="tile orange"><Icon size={17}/></span><span><strong>{r.name}</strong><small>{data.clients.find(c=>c.id===r.clientId)?.name || modules[r.kind].label}</small></span><time>{fmtDate(r.date)}</time></button>;}):<p className="empty">Nenhuma atividade registrada.</p>}</article>
    <article className="panel goal"><div className="panel-head"><div><h2>Meta mensal</h2><p>Faturamento realizado</p></div><span className="tile orange"><Target size={18}/></span></div><div className="goal-value"><strong>{percentage}%</strong><span>da meta</span></div><progress value={Math.min(percentage,100)} max={100}/><div className="goal-line"><span>{money(current)}</span><strong>{money(goal)}</strong></div>{mode==='demo'&&<button className="text-button" onClick={()=>{const input=prompt('Meta mensal em reais',String(goal));const value=Number(input?.replace(',','.'));if(value>0&&value<=1e9){localStorage.setItem('s44-demo-goal',String(value));setGoal(value);}}}>Editar meta</button>}</article></div></>;
}

function App() {
  const [page,setPage]=useState(getPage),[mode,setMode]=useState<Mode|null>(null),[locked,setLocked]=useState(false);
  const [data,setData]=useState<Data>(empty),[notice,setNotice]=useState(''),[menu,setMenu]=useState(false),[query,setQuery]=useState('');
  const [editing,setEditing]=useState<{kind:Kind;item:Item}|null>(null),[profile,setProfile]=useState<string|null>(null),[preview,setPreview]=useState<Item|null>(null),[link,setLink]=useState(''),[busy,setBusy]=useState(false),[formError,setFormError]=useState('');
  const [clientFilter,setClientFilter]=useState('');
  useEffect(()=>{
    const onHash=()=>setPage(getPage());
    addEventListener('hashchange',onHash);
    async function start() {
      if (demoMode) {setMode('demo');setData(loadDemo());return;}
      try {
        const session=await api<{mode:Mode;authenticated:boolean}>('/api/session');
        if(session.mode==='demo'){setData(loadDemo());setMode('demo');}
        else if(session.authenticated){setData(await api<Data>('/api/data'));setMode('private');}
        else {setMode('private');setLocked(true);}
      } catch {setNotice('Não foi possível carregar a plataforma. Atualize para tentar novamente.');}
    }
    void start();
    return ()=>removeEventListener('hashchange',onHash);
  },[]);
  useEffect(()=>{
    if (!(editing||profile||preview)) return;
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape'&&!busy){setEditing(null);setProfile(null);setPreview(null);}};
    addEventListener('keydown',close);
    return ()=>removeEventListener('keydown',close);
  },[editing,profile,preview,busy]);
  function go(next:Page,clientId='') {
    setPage(next);location.hash=next;setMenu(false);setQuery('');setClientFilter(clientId);setProfile(null);
    window.scrollTo(0,0);
  }
  const clientName=(id:string)=>data.clients.find(c=>c.id===id)?.name || '—';
  const openEdit=(kind:Kind,item?:Item,clientId='')=>{
    setFormError('');
    const defaults:Item={id:crypto.randomUUID(),name:'',clientId};
    for (const [field,,type] of modules[kind].fields) if(Array.isArray(type)) defaults[field]=type[0];
    if(kind==='decks'&&clientId) defaults.publicLabel=clientName(clientId);
    setEditing({kind,item:item||defaults});
  };
  function update(kind:Kind,items:Item[]) {
    const next={...data,[kind]:items};
    if(mode==='demo') localStorage.setItem(localKey,JSON.stringify(next));
    setData(next);
  }
  async function persist(kind:Kind,raw:Item) {
    const item=validate(kind,raw);
    if (mode==='private') await api('/api/records/'+kind+'/'+item.id,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(item)});
    const exists=data[kind].some(r=>r.id===item.id);
    update(kind,exists?data[kind].map(r=>r.id===item.id?item:r):[item,...data[kind]]);
  }
  async function submit(event:FormEvent) {
    event.preventDefault();
    if(!editing||busy)return;
    setBusy(true);setFormError('');
    try {await persist(editing.kind,editing.item);setEditing(null);setNotice('Registro salvo.');}
    catch(error){setFormError((error as Error).message);}
    finally{setBusy(false);}
  }
  async function remove(kind:Kind,item:Item) {
    if(busy||!confirm('Excluir “'+item.name+'”?'))return;
    setBusy(true);
    try {
      if(kind==='clients'&&Object.values(data).some(items=>items.some(r=>r.clientId===item.id))) throw new Error('Remova ou transfira os registros vinculados antes de excluir o cliente.');
      if(mode==='private')await api('/api/records/'+kind+'/'+item.id,{method:'DELETE'});
      update(kind,data[kind].filter(r=>r.id!==item.id));setEditing(null);setNotice('Registro excluído.');
    } catch(error){setFormError((error as Error).message);}
    finally{setBusy(false);}
  }
  async function move(item:Item,status:string) {
    if(busy||item.status===status)return;
    setBusy(true);
    try{await persist('sales',{...item,status});setNotice('Oportunidade movida para '+status+'.');}
    catch(error){setNotice((error as Error).message);}
    finally{setBusy(false);}
  }
  async function pdf(item:Item) {
    try {
      const {jsPDF}=await import('jspdf');
      const doc=new jsPDF();
      doc.setFillColor('#150D0A');doc.rect(0,0,210,48,'F');
      doc.setTextColor('#FFFFFF');doc.setFontSize(24);doc.text('S44 Assist',19,23);
      doc.setFontSize(11);doc.text('Tecnologia que resolve.',19,33);
      doc.setTextColor('#150D0A');doc.setFontSize(12);doc.text('PROPOSTA COMERCIAL',19,63);
      doc.setFontSize(22);const title=doc.splitTextToSize(item.name,172);doc.text(title,19,77);
      let y=77+title.length*9;
      doc.setFontSize(12);const client=doc.splitTextToSize('Cliente: '+clientName(item.clientId),172);doc.text(client,19,y);y+=client.length*6;
      doc.text('Validade: '+fmtDate(item.date),19,y);y+=9;
      doc.setTextColor('#9C4416');doc.setFontSize(16);doc.text('Investimento: '+money(amount(item)),19,y);y+=15;
      doc.setFontSize(11);doc.setTextColor('#24282F');
      for(const line of doc.splitTextToSize(item.notes||'Escopo a combinar.',172)){if(y>275){doc.addPage();y=23;}doc.text(line,19,y);y+=6;}
      const pages=doc.getNumberOfPages();
      for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(9);doc.setTextColor('#666666');doc.text('S44 Assist  |  '+i+' / '+pages,19,288);if(mode==='demo')doc.text('DADOS DEMONSTRATIVOS',190,288,{align:'right'});}
      doc.save('proposta-s44-'+item.id+'.pdf');
    } catch {setNotice('Não foi possível gerar o PDF.');}
  }
  const openPreview=(item:Item)=>{setLink('');setPreview(item);};
  async function share(item:Item) {
    setBusy(true);
    try{
      const path=mode==='demo'?'/#live='+encodeURIComponent(JSON.stringify(publicDeck(item))):(await api<{path:string}>('/api/shares/'+item.id,{method:'POST'})).path;
      const address=new URL(path,location.origin).href;setLink(address);
      try{await navigator.clipboard.writeText(address);setNotice('Link copiado.');}catch{setNotice('Link pronto para copiar.');}
    }catch(error){setNotice((error as Error).message);}
    finally{setBusy(false);}
  }
  async function revoke(item:Item) {
    setBusy(true);
    try{await api('/api/shares/'+item.id,{method:'DELETE'});setLink('');setNotice('Link revogado.');}
    catch(error){setNotice((error as Error).message);}
    finally{setBusy(false);}
  }
  if(!mode||locked)return <div className="gate"><Brand/><h1>{locked?'Acesso restrito':notice?'Falha ao carregar':'Carregando sua área de trabalho'}</h1><p>{locked?'Entre pelo endereço protegido da equipe no Cloudflare Access.':notice}</p>{notice&&<button className="primary" onClick={()=>location.reload()}>Tentar novamente</button>}</div>;

  const module=page==='dashboard'||page==='ai'?null:page;
  const rows=module?data[module].filter(r=>(!clientFilter||r.clientId===clientFilter)&&[r.name,r.contact,r.email,r.status,clientName(r.clientId)].join(' ').toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR').trim())):[];
  const selectedClient=data.clients.find(r=>r.id===profile);
  const finance=data.finance.filter(r=>!clientFilter||r.clientId===clientFilter);
  const total=(type:string,status:string)=>finance.filter(r=>r.type===type&&r.status===status).reduce((n,r)=>n+amount(r),0);
  const dateLabel=new Intl.DateTimeFormat('pt-BR',{dateStyle:'long',timeZone:'America/Fortaleza'}).format(new Date());
  const headings:Record<Page,[string,string]>={dashboard:['Visão geral','Acompanhe a operação e os indicadores comerciais da S44 Assist.'],clients:['Clientes','Centralize contatos, histórico e registros de cada cliente.'],sales:['Funil de vendas','Acompanhe oportunidades da prospecção ao fechamento.'],proposals:['Propostas comerciais','Crie orçamentos e exporte propostas em PDF.'],decks:['LiveDeck','Crie apresentações interativas e compartilhe com clientes.'],finance:['Financeiro','Registre receitas, despesas e contas a receber.'],projects:['Projetos','Acompanhe o andamento, as entregas e os prazos.'],products:['Produtos digitais','Controle seu catálogo e registre vendas da Kiwify e da Hotmart.'],agenda:['Agenda','Organize reuniões e compromissos comerciais.'],history:['Histórico de contatos','Registre as interações com clientes.'],ai:['S44 AI','Área reservada para futuras integrações de inteligência artificial.']};
  return <div className="shell">
    {menu&&<button className="scrim" aria-label="Fechar menu" onClick={()=>setMenu(false)}/>}
    <aside className={'sidebar '+(menu?'visible':'')}><Brand/><nav>{groups.map(group=><div className="nav-group" key={group.name}><small>{group.name}</small>{group.pages.map(p=>{const Icon=icons[p];return <button key={p} aria-current={page===p?'page':undefined} className={page===p?'active':''} onClick={()=>go(p)}><Icon size={18}/><span>{label(p)}</span>{page===p&&<span className="nav-dot"/>}</button>;})}</div>)}</nav><div className="sidebar-foot"><div className="avatar">S44</div><div><strong>S44 Assist</strong><small>Tecnologia que resolve.</small></div></div></aside>
    <div className="workspace"><header className="topbar"><div><button className="icon-button mobile-menu" aria-label="Abrir menu" onClick={()=>setMenu(!menu)}><Menu size={22}/></button><span>Workspace</span><ChevronRight size={14}/><strong>{label(page)}</strong></div><div><span className="header-date"><CalendarDays size={16}/>{dateLabel}</span><div className="avatar top-avatar">S44</div></div></header>
    <main><div className="title-row"><div><div className="eyebrow"><span/>{mode==='demo'?'Dados demonstrativos':'S44 Assist'}</div><h1>{headings[page][0]}</h1><p>{headings[page][1]}</p></div>{(module||page==='dashboard')&&<button className="primary" onClick={()=>openEdit(module||'clients',undefined,clientFilter)}><Plus size={18}/>{module?'Adicionar '+modules[module].singular:'Novo cliente'}</button>}</div>
    {page==='dashboard'&&<Dashboard data={data} go={go} mode={mode}/>}
    {page==='ai'&&<article className="panel empty big-empty"><Sparkles size={32}/><h2>Integração futura</h2><p>Nenhum provedor de IA conectado.</p></article>}
    {module&&<><div className="toolbar"><label className="search"><Search size={18}/><input placeholder={'Buscar em '+label(page).toLowerCase()} aria-label="Buscar registros" value={query} onChange={e=>setQuery(e.target.value)}/></label>{clientFilter&&<button className="secondary" onClick={()=>setClientFilter('')}>{clientName(clientFilter)} <X size={15}/></button>}{module==='products'&&mode==='private'&&<button className="secondary" onClick={async()=>{try{const result=await api<{connected:boolean;webhookConfigured:boolean}>('/api/kiwify/status');setNotice(result.webhookConfigured?'Acesso à API verificado. Confira o envio de teste no painel da Kiwify.':'Acesso à API verificado. Configuração do webhook pendente.');}catch(error){setNotice((error as Error).message);}}}>Verificar conexão Kiwify</button>}{module==='clients'&&<button className="secondary" onClick={()=>go('history')}><Activity size={16}/>Histórico</button>}<span className="result-count">{rows.length} {rows.length===1?'registro':'registros'}</span></div>
    {module==='finance'&&<div className="metrics finance-metrics">{[['Receitas liquidadas',total('Receita','Liquidado')],['Despesas liquidadas',total('Despesa','Liquidado')],['Contas a receber',total('Receita','Pendente')],['Saldo de caixa',total('Receita','Liquidado')-total('Despesa','Liquidado')]].map(([name,value])=><article className="panel metric" key={name}><p>{name}</p><strong>{money(Number(value))}</strong></article>)}</div>}
    {module==='sales'?<div className="kanban">{stages.map((stage,i)=>{const items=rows.filter(r=>r.status===stage);return <section className="panel kanban-col" key={stage} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const item=rows.find(r=>r.id===e.dataTransfer.getData('text/plain'));if(item)void move(item,stage);}}><h2><i className={'dot stage-'+i}/>{stage}<span>{items.length}</span></h2><small>{money(items.reduce((sum,it)=>sum+amount(it),0))}</small>{items.map(item=><article draggable={!busy} onDragStart={e=>e.dataTransfer.setData('text/plain',item.id)} key={item.id} className="deal"><button className="name-button" onClick={()=>openEdit('sales',item)}>{item.name}</button><p>{clientName(item.clientId)}</p><strong>{money(amount(item))}</strong><select aria-label={'Etapa de '+item.name} disabled={busy} value={item.status} onChange={e=>void move(item,e.target.value)}>{stages.map(s=><option key={s}>{s}</option>)}</select></article>)}</section>;})}</div>:
    <section className="panel records">{!rows.length?<div className="empty big-empty"><Search size={24}/><h2>Nenhum registro encontrado</h2><p>Adicione um registro ou ajuste a busca.</p></div>:<div className="table-scroll"><table><thead><tr><th>{module==='clients'?'Empresa':'Nome'}</th><th>{module==='clients'?'Contato':module==='products'?'Plataforma':'Cliente'}</th><th>{module==='products'?'Vendas':module==='decks'?'Personalização':'Status'}</th><th>{['finance','proposals','products'].includes(module)?'Valor':module==='clients'?'Segmento':module==='decks'?'':'Data'}</th><th>Ações</th></tr></thead><tbody>{(module==='agenda'?[...rows].sort((a,b)=>a.date.localeCompare(b.date)):rows).map(item=><tr key={item.id}><td><button className="name-button table-name" onClick={()=>module==='clients'?setProfile(item.id):openEdit(module,item)}><span className="avatar table-avatar">{initials(item.name)}</span>{item.name}</button></td><td>{module==='clients'?<>{item.contact||'—'}{item.email&&<small>{item.email}</small>}</>:module==='products'?item.type:clientName(item.clientId)}</td><td>{module==='products'?item.units||'0':module==='decks'?item.publicLabel:<Status value={item.status}/>}</td><td>{['finance','proposals','products'].includes(module)?money(amount(item)):module==='clients'?item.sector||'—':module==='decks'?'':fmtDate(item.date)}</td><td><div className="row-actions">{module==='proposals'&&<button className="secondary" onClick={()=>void pdf(item)} title="Baixar PDF"><ArrowDown size={15}/>PDF</button>}{module==='decks'&&<button className="secondary" onClick={()=>openPreview(item)}>Abrir</button>}{module==='products'&&item.url&&<a className="secondary" href={item.url} target="_blank" rel="noreferrer">Página de venda</a>}<button className="secondary" onClick={()=>openEdit(module,item)}>Editar</button></div></td></tr>)}</tbody></table></div>}</section>}</>}
    </main></div>
    {notice&&<div className="toast" role="status">{notice}<button className="icon-button" aria-label="Fechar aviso" onClick={()=>setNotice('')}><X size={17}/></button></div>}
    {selectedClient&&!editing&&!preview&&<div className="overlay"><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="profile-title"><div className="panel-head"><div><h2 id="profile-title">{selectedClient.name}</h2><p>{[selectedClient.contact,selectedClient.email,selectedClient.phone].filter(Boolean).join(' · ')}</p></div><button className="icon-button" aria-label="Fechar" onClick={()=>setProfile(null)}><X/></button></div>{selectedClient.notes&&<p>{selectedClient.notes}</p>}<div className="linked">{(['history','sales','proposals','decks','finance','projects','agenda'] as Kind[]).map(k=><div key={k}><button className="text-button" onClick={()=>go(k,selectedClient.id)}>{modules[k].label} ({data[k].filter(r=>r.clientId===selectedClient.id).length})</button><button className="icon-button" aria-label={'Adicionar '+modules[k].singular} onClick={()=>openEdit(k,undefined,selectedClient.id)}><Plus size={18}/></button></div>)}</div></section></div>}
    {editing&&<div className="overlay"><section className="dialog" role="dialog" aria-modal="true" aria-labelledby="form-title"><div className="panel-head"><div><h2 id="form-title">{data[editing.kind].some(r=>r.id===editing.item.id)?'Editar':'Adicionar'} {modules[editing.kind].singular}</h2>{editing.kind==='decks'&&<p>Somente o título, o nome público e o texto público entram na apresentação.</p>}</div><button className="icon-button" aria-label="Fechar" disabled={busy} onClick={()=>setEditing(null)}><X/></button></div><form onSubmit={submit}>{modules[editing.kind].fields.map(([key,name,type],index)=>{
      const value=editing.item[key]||'';
      const change=(value:string)=>setEditing({...editing,item:{...editing.item,[key]:value,...(key==='clientId'&&editing.kind==='decks'?{publicLabel:value?clientName(value):''}:{})}});
      return <label key={key}>{name}{Array.isArray(type)?<select aria-label={name} value={value} onChange={e=>change(e.target.value)}>{type.map(opt=><option key={opt}>{opt}</option>)}</select>:type==='client'?<select aria-label={name} value={value} onChange={e=>change(e.target.value)}><option value="">Selecione um cliente</option>{data.clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>:type==='textarea'?<textarea value={value} maxLength={3000} onChange={e=>change(e.target.value)}/>:<input autoFocus={index===0} required={['name','amount','publicLabel'].includes(key)} type={type==='integer'?'number':type||'text'} min={['number','integer'].includes(type||'')?0:undefined} step={type==='number'?'0.01':type==='integer'?'1':undefined} value={value} maxLength={240} onChange={e=>change(e.target.value)}/>}</label>;
    })}{formError&&<p role="alert" className="error">{formError}</p>}<footer>{data[editing.kind].some(r=>r.id===editing.item.id)&&<button type="button" className="danger" disabled={busy} onClick={()=>void remove(editing.kind,editing.item)}>Excluir</button>}<button type="submit" className="primary" disabled={busy}>{busy?'Salvando…':'Salvar'}</button></footer></form></section></div>}
    {preview&&<div className="overlay"><section className="dialog wide" role="dialog" aria-modal="true" aria-labelledby="deck-title"><div className="panel-head"><div><h2 id="deck-title">{preview.name}</h2><p>Apresentação para {preview.publicLabel}</p></div><button className="icon-button" aria-label="Fechar" onClick={()=>setPreview(null)}><X/></button></div><iframe title="Prévia LiveDeck" sandbox="allow-scripts" srcDoc={liveHtml(publicDeck(preview))}/><div className="row-actions"><button className="primary" disabled={busy} onClick={()=>void share(preview)}>Compartilhar link</button><button className="secondary" onClick={()=>download(new Blob([liveHtml(publicDeck(preview))],{type:'text/html;charset=utf-8'}),'livedeck-'+preview.id+'.html')}>Exportar HTML</button>{mode==='private'&&<button className="danger" disabled={busy} onClick={()=>void revoke(preview)}>Revogar link</button>}</div>{link&&<label className="shared-link">Link público<input type="url" readOnly value={link} onFocus={e=>e.target.select()}/></label>}</section></div>}
  </div>;
}

function PublicView() {
  try {
    const data=JSON.parse(decodeURIComponent(location.hash.slice(6))) as PublicDeck;
    if(![data.title,data.client,data.description].every(value=>typeof value==='string'&&value.length<=3000)) throw new Error();
    return <iframe className="public-frame" title="LiveDeck público" sandbox="allow-scripts" srcDoc={liveHtml(data)}/>;
  }catch{return <div className="gate"><Brand/><h1>Apresentação indisponível</h1><p>Confira o link recebido.</p></div>;}
}

createRoot(document.getElementById('root')!).render(location.hash.startsWith('#live=')?<PublicView/>:<App/>);
