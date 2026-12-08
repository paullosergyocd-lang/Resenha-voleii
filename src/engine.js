function initialMatch(target=21) {return {set:1,target,scores:{blue:0,orange:0},elapsed:0,started:null,winner:null,finished:false,history:[],log:[],last:null,credits:[]};}

function other(t){return t==="blue"?"orange":"blue";}

function validTeam(t){return t==="blue"||t==="orange";}

function elapsedAt(m,now){return m.elapsed+(m.started===null?0:Math.max(0,now-m.started));}

function applyScore(m,team,delta,now,source="manual",reason="",player=null){
 if(!validTeam(team)||![1,-1].includes(delta)||(m.winner&&delta===1)||m.scores[team]+delta<0)return m;
 const scores={...m.scores,[team]:m.scores[team]+delta};
 const credits=[...m.credits];
 if(delta===1){const valid=Number.isInteger(player)&&(team==="blue"?player>=1&&player<=6:player>=7&&player<=12);credits.push({team,player:valid?player:null,reason});}
 else{const i=credits.map(c=>c.team).lastIndexOf(team);if(i>=0)credits.splice(i,1);}
 const winner=scores.blue>=m.target?"blue":scores.orange>=m.target?"orange":null;
 return {...m,scores,credits,winner,elapsed:winner?elapsedAt(m,now):m.elapsed,started:winner?null:m.started,last:{team,delta,source,reason},log:[...m.log,{set:m.set,team,delta,source,reason,at:now}].slice(-500)};
}

function move(m,a){
 const now=a.now;
 if(m.finished&&a.type!=="reset")return m;
 switch(a.type){
 case "score":return applyScore(m,a.team,a.delta,now,a.source,a.reason,a.player);
 case "timer":return m.winner?m:m.started===null?{...m,started:now}:{...m,elapsed:elapsedAt(m,now),started:null};
 case "target":return !m.winner&&!m.scores.blue&&!m.scores.orange&&Number.isInteger(a.value)&&a.value>=1&&a.value<=99?{...m,target:a.value}:m;
 case "next":return !m.winner?m:{...initialMatch(m.target),set:m.set+1,history:[...m.history,{set:m.set,scores:m.scores,winner:m.winner,elapsed:m.elapsed,ranking:rankPlayers(m)}],log:m.log};
 case "finish":return m.winner?{...m,finished:true}:m;
 case "reset":return initialMatch(m.target);
 default:return m;
 }
}

function newRally(){return {team:null,contacts:0,lastPlayer:null,lastTeam:null,finished:false,seen:[]};}

function rallyEvent(r,e){
 if(r.finished||!e||typeof e.id!=="string"||!e.id||r.seen.includes(e.id)||e.confirmed!==true)return {rally:r,decision:null};
 const q={...r,seen:[...r.seen,e.id]};
 const finish=(winner,reason,player=null)=>({rally:{...q,finished:true},decision:{winner,reason,player,eventId:e.id}});
 if(e.type==="touch"&&validTeam(e.team)&&Number.isInteger(e.player)&&e.player>=1&&e.player<=12){
  const n=q.team===e.team?q.contacts+1:1;
  if(q.lastTeam===e.team&&q.lastPlayer===e.player)return finish(other(e.team),"dois toques consecutivos");
  if(n>3)return finish(other(e.team),"quatro toques");
  return {rally:{...q,team:e.team,contacts:n,lastTeam:e.team,lastPlayer:e.player},decision:null};
 }
 if(e.type==="cross"&&validTeam(e.from)&&q.team===e.from)return {rally:{...q,team:other(e.from),contacts:0},decision:null};
 if(e.type==="ground"&&validTeam(e.side)){const w=other(e.side);return finish(w,e.onLine===true?"bola na linha":"bola dentro",q.lastTeam===w?q.lastPlayer:null);}
 if(e.type==="out"&&validTeam(q.lastTeam))return finish(other(q.lastTeam),"bola fora");
 return {rally:q,decision:null};
}

function normalize(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[,!.?]/g," ").trim().replace(/\s+/g," ");}
function parseCommand(s,names={blue:"Azul",orange:"Laranja"},aliases={}){
 const m=normalize(s).match(/^resenha (ponto|marca(?:r)?(?: (?:esse|o))? ponto|tira ponto|retira ponto) (?:(?:do|da|para o|para a) )?(?:(?:time|equipe) )?(.+)$/);
 if(!m)return null;
 const exact=["blue","orange"].filter(k=>normalize(names[k])===m[2]||normalize(aliases[k]||"")===m[2]);
 const candidates=exact.length?exact:["blue","orange"].filter(k=>k==="blue"?m[2]==="azul":["laranja","vermelho"].includes(m[2]));
 return candidates.length===1?{team:candidates[0],delta:/^(tira|retira)/.test(m[1])?-1:1}:null;
}
function rankPlayers(m){const totals={};for(const c of m.credits)if(c.player!==null)totals[c.player]=(totals[c.player]||0)+1;return Object.entries(totals).map(([player,points])=>({player:Number(player),points})).sort((a,b)=>b.points-a.points||a.player-b.player).slice(0,3);}
function spokenTime(ms){const sec=Math.floor(Math.max(0,ms)/1000),m=Math.floor(sec/60),s=sec%60,p=[];if(m)p.push(m+(m===1?" minuto":" minutos"));if(s||!m)p.push(s+(s===1?" segundo":" segundos"));return p.join(" e ");}
module.exports={initialMatch,elapsedAt,move,newRally,rallyEvent,parseCommand,rankPlayers,spokenTime,normalize};
