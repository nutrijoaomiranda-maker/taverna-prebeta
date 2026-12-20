/* =====================================================================
   MOTOR DO PRÉ-BETA: guarda tudo no celular (localStorage).
   O formato já é o que vai subir para o Firebase em janeiro:
   um documento por pessoa, com plano, XP e um registro por dia.
   ===================================================================== */
(function(){
const CHAVE='heroi_v1';
const XPT=[[65,80,50,50,100],[87,107,67,67,133],[108,133,83,83,167],[130,160,100,100,200],[152,187,117,117,233],
  [173,213,133,133,267],[195,240,150,150,300],[217,267,167,167,333],[238,293,183,183,367],[260,320,200,200,400],[280,345,215,215,430]];
const CLASSES=['guerreiro','druida','mago','clerigo','feiticeiro','bardo']; /* feiticeiro = Arqueiro (chave antiga) */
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
function novo(){const z=()=>Object.fromEntries(CLASSES.map(c=>[c,0]));
  return {v:1,criado:null,inicio:null,cls:'guerreiro',escolhidas:[],tour:false,abertas:Object.fromEntries(CLASSES.map(c=>[c,false])),
  plano:{},xp:z(),forjadas:z(),dias:{},travas:[],
  id:'p_'+Math.random().toString(36).slice(2,10)}}
let D;
function carrega(){try{D=JSON.parse(localStorage.getItem(CHAVE))||novo()}catch(e){D=novo()}
  if(!D.v)D=novo();D.xp=D.xp||{};D.forjadas=D.forjadas||{};D.abertas=D.abertas||{};D.escolhidas=D.escolhidas||[];CLASSES.forEach(c=>{D.xp[c]=D.xp[c]||0;D.forjadas[c]=D.forjadas[c]||0;D.abertas[c]=!!D.abertas[c]});return D}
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
    s:['Passe o dia sem bebida alcoólica, mesmo com programa social.','Passe o dia sem frituras.','Troque o pedido de delivery por uma refeição feita por você.','Vá à feira ou ao sacolão e compre 1 fruta e 1 legume que você nunca experimentou.','Cozinhe uma receita nova do zero.','Deixe pré-preparos ou marmitas prontos para 2 dias da semana.','Faça a lista de compras da semana antes de ir ao mercado.','Faça uma refeição com família ou amigos, à mesa e sem telas.','Arrume a geladeira com frutas e legumes lavados e na frente.','Passe o dia sem bebidas açucaradas.','Faça uma versão caseira de um prato da sua infância.']},
  mago:{c:['Troque 10 minutos de rede social por leitura.','Leia no transporte em vez de olhar o celular.','Ouça um podcast ou audiolivro no trajeto.','Deixe um livro na mesa de cabeceira ou na bolsa.','Leia 1 página antes de dormir, no lugar do celular.','Compartilhe com um amigo algo que você aprendeu hoje.','Procure o significado de uma palavra que você não conhecia.','Faça uma pergunta a alguém que entende mais que você de um assunto.','Ensine algo que você sabe para alguém.','Faça palavras cruzadas, sudoku ou um quebra-cabeça.','Assista a um vídeo educativo sobre um assunto de que você gosta.','Escolha o próximo livro que você vai ler.'],
    s:['Vá a uma livraria, biblioteca ou sebo.','Termine um capítulo inteiro de um livro.','Leia por 1 hora num lugar agradável: parque, café, varanda.','Visite um museu, uma exposição ou um centro cultural.','Assista a uma palestra ou aula longa sobre um tema novo.','Revise o que você estudou na semana.','Organize as leituras e os estudos da semana que vem.','Jogue um jogo de tabuleiro ou de estratégia com alguém.','Passe 3 horas da manhã offline, com um livro.']},
  clerigo:{c:['Tome o café da manhã sem olhar o celular.','Pegue 5 minutos de sol pela manhã.','Arrume a cama ao levantar.','Anote as 3 tarefas mais importantes de amanhã.','Diga não a um compromisso que não cabe hoje.','Faça uma pausa de 5 minutos sem tela no meio do trabalho.','Tome um banho com calma, sem pressa.','Deixe a roupa de amanhã separada.','Ouça uma música de que você gosta, só ouvindo.','Leia 10 minutos por prazer antes de dormir.','Desative as notificações de um aplicativo que te estressa.','Separe 5 coisas que você não usa para doar ou jogar fora.','Evite café depois das 16h.','Antes de dormir, lembre de 1 coisa boa que aconteceu hoje.','Deixe o quarto escuro e arrumado para dormir.'],
    s:['Passe 1 hora ao ar livre: parque, praça, praia, cachoeira ou quintal.','Durma e acorde no máximo 1 hora depois do seu horário da semana.','Faça um programa de dia com família ou amigos: piquenique, almoço, parque.','Escolha um lazer em que a bebida não seja o centro.','Fique 2 horas da manhã sem celular.','Dedique 1 hora a um hobby só seu.','Tire uma tarde sem compromissos, só para descansar.','Organize a semana que vem: agenda, roupas e casa em ordem para a segunda.','Visite um lugar com verde que você não conhece.','Vá dormir antes da meia-noite no sábado.']},
  feiticeiro:{c:['Mande mensagem para um contato da sua área que você não fala há tempos.','Agradeça alguém que te ajudou no trabalho.','Peça um feedback sobre algo que você entregou.','Anote uma conquista do seu dia de trabalho.','Comente ou compartilhe o post de alguém da sua área.','Escolha a tarefa mais importante de amanhã.','Limpe a caixa de entrada ou as mensagens pendentes.','Assista a uma aula curta sobre algo da sua profissão.'],
    cp:{0:['Responda um cliente antigo só para saber como ele está.','Poste um trabalho seu ou um bastidor do seu dia.','Anote as entradas e as saídas de hoje.','Peça para um cliente satisfeito indicar alguém.'],
        2:['Siga 3 empresas onde você gostaria de trabalhar.','Ajuste uma linha do currículo ou do perfil profissional.'],
        1:['Ofereça ajuda a um colega de outra área.']},
    s:['Planeje a semana de trabalho: as 3 flechas mais importantes e quando disparar.','Atualize o currículo, o portfólio ou o perfil profissional.','Tome um café ou mande áudio para alguém da sua área.','Organize as pastas e os arquivos do trabalho.','Revise os anéis do seu Grande Alvo e ajuste a mira.','Vá a um evento, feira ou encontro da sua área.'],
    sp:{0:['Revise os números do mês: entradas, saídas e clientes.','Faça a lista de clientes antigos que valem um contato.']}},
  bardo:{c:['Mande mensagem para alguém com quem você não fala há tempos.','Faça uma refeição com quem mora com você, sem celular na mesa.','Pergunte como foi o dia de alguém e escute sem olhar o celular.','Elogie alguém com sinceridade.','Agradeça alguém por algo que fez por você.','Ligue em vez de mandar áudio ou texto.','Mande uma foto antiga ou uma lembrança para alguém.','Ofereça ajuda a alguém, sem esperar pedir.','Cumprimente pelo nome o porteiro, o vizinho ou o atendente.','Diga "tenho orgulho de você" ou "te amo" para alguém.','Dê um abraço demorado em alguém de casa.','Responda uma mensagem que você estava deixando para depois.','Conte para alguém uma coisa boa que ele fez e que você nunca disse.','Chame alguém para um café ou uma caminhada nesta semana.','Quando chegar em casa, deixe o celular de lado nos primeiros 15 minutos.'],
    s:['Almoce ou tome um café com um amigo, ao vivo.','Faça um programa em família com os celulares guardados.','Visite um parente que você vê pouco.','Convide alguém para ir à sua casa.','Faça uma ligação longa para alguém que mora longe.','Passe 1 hora brincando com os filhos, sobrinhos ou afilhados.','Tenha um encontro a dois, só vocês.','Vá a um lugar para conhecer gente nova: grupo, aula, evento.','Cozinhe para alguém ou com alguém.']}};
function seeded(s){let h=2166136261;for(const ch of s){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)}return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%100000)/100000}}
function embaralha(arr,seed){const a=arr.slice(),r=seeded(seed);for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* sorteio sem repetir dentro da mesma semana */
/* o Arqueiro ganha ideias a mais conforme o momento de trabalho (0 por conta, 1 contratado, 2 buscando) */
function lista(cls,t){const b=BANCO[cls],pf=(D.plano.feiticeiro||{}).pf;return b[t].concat(b[t+'p']&&pf!=null&&b[t+'p'][pf]||[])}
function contrato(cls,k){k=k||hoje();const seg=soma(k,-semana(k)),l=lista(cls,'c');return embaralha(l,D.id+cls+seg)[semana(k)%l.length]}
function prova(cls,k){k=k||hoje();const seg=soma(k,-semana(k)),l=lista(cls,'s');return embaralha(l,D.id+cls+'s'+seg)[(semana(k)-5+l.length)%l.length]}
const fmt=n=>Number(n).toLocaleString('pt-BR');
function treinoHoje(k){const p=D.plano.guerreiro;return !!(p&&p.dias&&p.dias.includes(semana(k||hoje())))}
function missaoGuerreiro(k){const p=D.plano.guerreiro||{dias:[0,2,4],desc:'passos',passos:6000,res:20};
  const res=p.res?p.res+' minutos de qualquer atividade física':(p.resTxt||'o meu mínimo');
  if(treinoHoje(k))return {treino:true,m:'Dia de treino: faça a sua atividade',r:res};
  const m=p.desc==='passos'?`Dia de descanso: ${fmt(p.passos)} passos`:p.desc==='along'?'Dia de descanso: 15 minutos de alongamento':p.desc==='cami'?'Dia de descanso: caminhada leve de 20 minutos':'Dia de descanso: '+(p.descTxt||'a minha meta');
  const r=p.desc==='passos'?`${fmt(Math.round(p.passos/2/100)*100)} passos`:p.desc==='cami'?'caminhada de 10 minutos':p.desc==='along'?'7 minutos de alongamento':res;
  return {treino:false,m,r}}

const hora=m=>{m=((m%1440)+1440)%1440;const h=Math.floor(m/60),mi=m%60;return h+'h'+(mi?pad(mi):'')};
function missaoMago(k){k=k||hoje();const p=D.plano.mago||{livros:[''],minL:15,estudo:'',dias:[],minE:30};
  const livros=(p.livros||[]).filter(x=>x&&x.trim());
  if((p.dias||[]).includes(semana(k))){const o=p.semEst||!(p.estudo||'').trim()?'o que você quer aprender':p.estudo.trim();
    return {estudo:true,m:`Dia de estudo: estude ${o} por ${p.minE||30} minutos`,r:`${Math.max(5,Math.round((p.minE||30)/2))} minutos de estudo`}}
  const l=livros.length&&!p.semLivro?livros.map(x=>'"'+x.trim()+'"').join(' ou '):'algo de que você goste';
  return {estudo:false,m:`Leia ${l} por ${p.minL||15} minutos`,r:`${Math.max(5,Math.round((p.minL||15)/2))} minutos de leitura`,livros}}
const CONTA=['ler','música','hobby','caminhar','silêncio','cuidar de mim'],CASA=['arrumar a cama','lavar a louça','10 minutos arrumando','cuidar da roupa'];
function itensClerigo(){const p=D.plano.clerigo||{dorm:23*60,tempo:30,conta:[],desl:19*60,casa:[]};
  const ct=(p.conta||[]).map(i=>CONTA[i]).filter(Boolean),cs=(p.casa||[]).map(i=>CASA[i]).filter(Boolean);
  return [`Sono: deitei até as ${hora(p.dorm!=null?p.dorm:23*60)}`,`Tempo para mim: ${p.tempo||30} minutos${ct.length?' ('+ct.join(', ')+')':''}`,
    `${p.naoTrab?'Desliguei das obrigações':'Desliguei do trabalho'} às ${hora(p.desl!=null?p.desl:19*60)}`,'Pausa de 10 minutos sem tela',
    `Casa em ordem${cs.length?': '+cs.join(' e '):''}`]}
function missaoArqueiro(k){k=k||hoje();const p=D.plano.feiticeiro||{};const ga=(p.ga||'').trim();
  const subs=(p.subs||[]).map(s=>(s[0]||'').trim()).filter(Boolean);
  if(subs.length){const i=Math.floor(deChave(k).getTime()/864e5)%subs.length;return {m:`Uma tarefa que avance o anel "${subs[i]}"`,ga,anel:subs[i]}}
  if(ga&&!p.unk)return {m:`Uma tarefa que aproxime você de "${ga}"`,ga};
  return {m:'Faça hoje a tarefa mais importante do seu trabalho',ga}}
const LACOS=['Família','Amor','Amizade','Filhos','Trabalho'];
const GESTOS=[n=>`Ligue para ${n} e pergunte como está`,n=>`Mande uma mensagem carinhosa para ${n}`,n=>`Passe um tempo com ${n}, sem celular`,n=>`Faça um favor ou ofereça ajuda a ${n}`,n=>`Elogie ou agradeça ${n} por algo`];
function missaoBardo(k){k=k||hoje();const p=D.plano.bardo||{p:[]};const circ=(p.p||[]).filter(x=>x[0]&&x[0].trim()).map(x=>({n:x[0].trim(),l:LACOS[x[1]]||''}));
  const r='Mande uma mensagem curta para alguém do Círculo';
  if(!circ.length)return {m:'Faça um gesto de carinho para alguém importante para você',r};
  const feito=reg('bardo_m',k);let quem=feito&&feito.quem&&circ.find(c=>c.n===feito.quem);
  if(!quem){/* quem está há mais tempo sem gesto */const ult={};Object.keys(D.dias).filter(x=>x<k).sort().forEach(x=>{const r=D.dias[x].bardo_m;if(r&&r.quem&&!r.none)ult[r.quem]=x});
    quem=circ.slice().sort((a,b)=>(ult[a.n]||'')<(ult[b.n]||'')?-1:(ult[a.n]||'')>(ult[b.n]||'')?1:0)[0];
    const dias=ult[quem.n]?Math.round((deChave(k)-deChave(ult[quem.n]))/864e5):null;quem=Object.assign({},quem,{dias})}
  const g=GESTOS[Math.floor(deChave(k).getTime()/864e5)%GESTOS.length](quem.n);
  return {m:g+(quem.l?` (${quem.l})`:''),r,quem:quem.n,dias:quem.dias,circ}}

/* ---------- registrar ---------- */
function registra(id,info,k){k=k||hoje();const d=dia(k),antes=d[id]&&d[id].xp||0,cls=id.split('_')[0];
  const pAntes=progresso(cls).pecas;
  d[id]=Object.assign({},d[id]||{},info,{t:Date.now()});D.xp[cls]=Math.max(0,(D.xp[cls]||0)+(info.xp||0)-antes);salva();
  return {delta:(info.xp||0)-antes,novaPeca:progresso(cls).pecas>pAntes}}
function trava(cls,chips,txt,k){D.travas.push({d:k||hoje(),cls,chips:chips||[],txt:(txt||'').trim()});salva()}
function xpHoje(k){const d=D.dias[k||hoje()]||{};return Object.values(d).reduce((a,r)=>a+(r.xp||0),0)}

window.MOTOR={get D(){return D},salva,carrega,reset(){D=novo();salva()},hoje,soma,semana,curta,fimDeSemana,chave,deChave,
  cumpriu,qualquer,reg,registra,trava,xpHoje,progresso,XPT,contrato,prova,missaoGuerreiro,treinoHoje,missaoMago,itensClerigo,missaoArqueiro,missaoBardo,LACOS,hora,fmt,DIASEM,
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
