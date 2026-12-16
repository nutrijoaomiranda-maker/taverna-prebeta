/* =====================================================================
   MOTOR DO PRÉ-BETA: guarda tudo no celular (localStorage).
   O formato já é o que vai subir para o Firebase em janeiro:
   um documento por pessoa, com plano, XP e um registro por dia.
   ===================================================================== */
(function(){
const CHAVE='heroi_v1';
const XPT=[[65,80,50,50,100],[87,107,67,67,133],[108,133,83,83,167],[130,160,100,100,200],[152,187,117,117,233],
  [173,213,133,133,267],[195,240,150,150,300],[217,267,167,167,333],[238,293,183,183,367],[260,320,200,200,400],[280,345,215,215,430]];
const CLASSES=['guerreiro','druida'];
const DIASEM=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];

/* ---------- datas (sempre no horário do celular) ---------- */
const pad=n=>String(n).padStart(2,'0');
function chave(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function deChave(k){const [a,m,d]=k.split('-').map(Number);return new Date(a,m-1,d,12)}
function hojeData(){const d=new Date();if(window.__DESLOCA)d.setDate(d.getDate()+window.__DESLOCA);return d}
function hoje(){return chave(hojeData())}
function soma(k,n){const d=deChave(k);d.setDate(d.getDate()+n);return chave(d)}
function semana(k){return (deChave(k).getDay()+6)%7} /* 0 = segunda */
function fimDeSemana(k){return semana(k)>=5}
function curta(k){const d=deChave(k);return DIASEM[semana(k)]+', '+pad(d.getDate())+'/'+pad(d.getMonth()+1)}

/* ---------- o cofre ---------- */
function novo(){return {v:1,criado:null,inicio:null,cls:'guerreiro',tour:false,abertas:{guerreiro:false,druida:false},
  plano:{},xp:{guerreiro:0,druida:0},forjadas:{guerreiro:0,druida:0},dias:{},travas:[],
  id:'p_'+Math.random().toString(36).slice(2,10)}}
let D;
function carrega(){try{D=JSON.parse(localStorage.getItem(CHAVE))||novo()}catch(e){D=novo()}
  if(!D.v)D=novo();D.xp=D.xp||{};D.forjadas=D.forjadas||{};CLASSES.forEach(c=>{D.xp[c]=D.xp[c]||0;D.forjadas[c]=D.forjadas[c]||0});return D}
function salva(){try{localStorage.setItem(CHAVE,JSON.stringify(D))}catch(e){console.error('Não salvou',e)}
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}}
carrega();

/* ---------- registro do dia ---------- */
function dia(k){k=k||hoje();return D.dias[k]||(D.dias[k]={})}
function reg(id,k){const d=D.dias[k||hoje()];return d?d[id]||null:null}
/* um dia conta para a classe quando a Missão Principal ou a Resistência foi feita (Druida: 40% do checklist) */
function cumpriu(cls,k){const r=reg(cls+'_m',k);return !!(r&&!r.none)}
function qualquer(k){return CLASSES.some(c=>cumpriu(c,k))}
function seqAte(fn,k){let n=0;while(fn(k)){n++;k=soma(k,-1)}return n}
/* a sequência continua viva enquanto o dia de hoje ainda não acabou */
function seqViva(fn){const h=hoje();return fn(h)?seqAte(fn,h):seqAte(fn,soma(h,-1))}
function diasCumpridos(fn){return Object.keys(D.dias).filter(fn).sort()}
function recorde(fn){const ks=diasCumpridos(fn);let best=0,run=0,prev=null;ks.forEach(k=>{run=prev&&soma(prev,1)===k?run+1:1;best=Math.max(best,run);prev=k});return best}

/* ---------- XP e peças ---------- */
function progresso(cls){let xp=D.xp[cls]||0,n=0;
  for(let c=0;c<11;c++)for(let p=0;p<5;p++){const need=XPT[c][p];if(xp>=need){xp-=need;n++}else return {pecas:n,conj:c,got:p,into:xp,need,row:XPT[c]}}
  return {pecas:55,conj:10,got:5,into:0,need:0,row:XPT[10]}}

/* ---------- missões do dia ---------- */
const BANCO={
  guerreiro:{c:['Suba de escada em vez de pegar o elevador.','Desça um ponto antes ou estacione mais longe e caminhe.','Alongue-se por 5 minutos ao acordar.','Caminhe 10 minutos depois do almoço.','Deixe a roupa e o tênis de treino separados na noite anterior.','Marque na agenda o horário do treino de amanhã.','Chame alguém para treinar com você.','Troque um Uber ou uma carona por ir a pé.','Vá a pé à padaria, ao mercado ou à farmácia perto de casa.','Busque o almoço a pé em vez de pedir entrega.','Use o intervalo do trabalho para dar uma volta no quarteirão.','Leve o cachorro para um passeio mais longo que o normal.'],
    s:['Faça uma trilha ou uma caminhada num parque.','Dê um passeio de bike sem pressa, pode ser de aluguel ou compartilhada.','Faça um passeio a pé com família ou amigos.','Faça de 20 a 30 minutos de alongamento ou mobilidade.','Vá a pé a um compromisso do fim de semana.','Conheça a pé um bairro, uma feira ou um ponto da cidade novo para você.','Nade ou caminhe na praia, na piscina ou na cachoeira.','Leve uma criança ou o cachorro para brincar na praça.']},
  druida:{c:['Experimente uma fruta que você não come há tempos.','Faça uma refeição sem celular.','Coloque uma cor nova no prato: algo roxo, laranja ou vermelho.','Leve uma garrafa de água com você hoje.','Beba um copo de água assim que acordar.','Em uma refeição, solte o talher entre uma garfada e outra.','Tempere a comida com uma erva ou especiaria que você não costuma usar.','Troque o refrigerante ou o suco de caixinha por água ou chá.','Leia o rótulo de um alimento que você come sempre.','Prepare um lanche em casa para levar.','Coma uma leguminosa hoje: feijão, lentilha ou grão-de-bico.','Coma à mesa, não no sofá nem na cama.','Coma uma castanha, amendoim ou semente.','Prove um legume preparado de um jeito diferente: assado, grelhado ou cru.','Coma uma fruta de sobremesa.','Lave frutas e deixe à vista na cozinha.','Na primeira garfada, preste atenção ao sabor e à textura.','Cozinhe algo com alguém ou para alguém.','Monte um prato com pelo menos 3 cores.','Tome um chá ou água com fruta no lugar de um doce.'],
    s:['Passe o dia sem bebida alcoólica, mesmo com programa social.','Passe o dia sem frituras.','Troque o pedido de delivery por uma refeição feita por você.','Vá à feira ou ao sacolão e compre 1 fruta e 1 legume que você nunca experimentou.','Cozinhe uma receita nova do zero.','Deixe pré-preparos ou marmitas prontos para 2 dias da semana.','Faça a lista de compras da semana antes de ir ao mercado.','Faça uma refeição com família ou amigos, à mesa e sem telas.','Arrume a geladeira com frutas e legumes lavados e na frente.','Passe o dia sem bebidas açucaradas.','Faça uma versão caseira de um prato da sua infância.']}};
function seeded(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%100000)/100000}}
function embaralha(arr,seed){const a=arr.slice(),r=seeded(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* sorteio sem repetir dentro da mesma semana */
function contrato(cls,k){k=k||hoje();const seg=soma(k,-semana(k));return embaralha(BANCO[cls].c,D.id+cls+seg)[semana(k)%BANCO[cls].c.length]}
function prova(cls,k){k=k||hoje();const seg=soma(k,-semana(k));return embaralha(BANCO[cls].s,D.id+cls+'s'+seg)[semana(k)-5]}
const fmt=n=>Number(n).toLocaleString('pt-BR');
function treinoHoje(k){const p=D.plano.guerreiro;return !!(p&&p.dias&&p.dias.includes(semana(k||hoje())))}
function missaoGuerreiro(k){const p=D.plano.guerreiro||{dias:[0,2,4],desc:'passos',passos:6000,res:20};
  const res=p.res?p.res+' minutos de qualquer atividade física':(p.resTxt||'o meu mínimo');
  if(treinoHoje(k))return {treino:true,m:'Dia de treino: faça a sua atividade',r:res};
  const m=p.desc==='passos'?`Dia de descanso: ${fmt(p.passos)} passos`:p.desc==='along'?'Dia de descanso: 15 minutos de alongamento':p.desc==='cami'?'Dia de descanso: caminhada leve de 20 minutos':'Dia de descanso: '+(p.descTxt||'a minha meta');
  const r=p.desc==='passos'?`${fmt(Math.round(p.passos/2/100)*100)} passos`:p.desc==='cami'?'caminhada de 10 minutos':p.desc==='along'?'7 minutos de alongamento':res;
  return {treino:false,m,r}}

/* ---------- registrar ---------- */
function registra(id,info,k){k=k||hoje();const d=dia(k),antes=d[id]&&d[id].xp||0,cls=id.split('_')[0];
  const pAntes=progresso(cls).pecas;
  d[id]=Object.assign({},d[id]||{},info,{t:Date.now()});D.xp[cls]=Math.max(0,(D.xp[cls]||0)+(info.xp||0)-antes);salva();
  return {delta:(info.xp||0)-antes,novaPeca:progresso(cls).pecas>pAntes}}
function trava(cls,chips,txt,k){D.travas.push({d:k||hoje(),cls,chips:chips||[],txt:(txt||'').trim()});salva()}
function xpHoje(k){const d=D.dias[k||hoje()]||{};return Object.values(d).reduce((a,r)=>a+(r.xp||0),0)}

window.MOTOR={get D(){return D},salva,carrega,reset(){D=novo();salva()},hoje,soma,semana,curta,fimDeSemana,chave,deChave,
  cumpriu,qualquer,reg,registra,trava,xpHoje,progresso,XPT,contrato,prova,missaoGuerreiro,treinoHoje,fmt,DIASEM,
  fogo(){return seqViva(qualquer)},
  missoes(){return Object.values(D.dias).reduce((n,d)=>n+Object.values(d).filter(r=>r.xp>0&&!r.none).length,0)},
  seq(cls){return seqViva(k=>cumpriu(cls,k))},
  recorde(cls){return cls?recorde(k=>cumpriu(cls,k)):recorde(qualquer)},
  total(cls){return diasCumpridos(k=>cumpriu(cls,k)).length},
  datasMarco(cls,limites,tipo){/* data em que cada marco foi atingido */
    const ks=diasCumpridos(k=>cumpriu(cls,k));const out=[];let run=0,prev=null,best=0;
    ks.forEach((k,i)=>{run=prev&&soma(prev,1)===k?run+1:1;prev=k;const v=tipo==='tot'?i+1:run;
      limites.forEach((l,j)=>{if(v>=l&&!out[j])out[j]=k})});return out},
  CLASSES};
})();
