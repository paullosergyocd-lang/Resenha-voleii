function initialMatch(target=21) {return {set:1,target,scores:{blue:0,orange:0},elapsed:0,started:null,winner:null,history:[],log:[],last:null};}

function other(t){return t==="blue"?"orange":"blue";}

function validTeam(t){return t==="blue"||t==="orange";}

function elapsedAt(m,now){return m.elapsed+(m.started===null?0:Math.max(0,now-m.started));}

function applyScore(m,team,delta,now,source="manual",reason=""){
 if(!validTeam(team)||![1,-1].includes(delta)||(m.winner&&delta===1)||m.scores[team]+delta<0)return m;
 const scores={...m.scores,[team]:m.scores[team]+delta};
 const winner=scores.blue>=m.target?"blue":scores.orange>=m.target?"orange":null;
 return {...m,scores,winner,elapsed:winner?elapsedAt(m,now):m.elapsed,started:winner?null:m.started,last:{team,delta,source,reason},log:[...m.log,{set:m.set,team,delta,source,reason,at:now}].slice(-500)};
}

function move(m,a){
 const now=a.now;
 switch(a.type){
 case "score":return applyScore(m,a.team,a.delta,now,a.source,a.reason);
 case "timer":return m.winner?m:m.started===null?{...m,started:now}:{...m,elapsed:elapsedAt(m,now),started:null};
 case "target":return !m.winner&&!m.scores.blue&&!m.scores.orange&&Number.isInteger(a.value)&&a.value>=1&&a.value<=99?{...m,target:a.value}:m;
 case "next":return !m.winner?m:{...initialMatch(m.target),set:m.set+1,history:[...m.history,{set:m.set,scores:m.scores,winner:m.winner,elapsed:m.elapsed}],log:m.log};
 case "reset":return initialMatch(m.target);
 default:return m;
 }
}

function newRally(){return {team:null,contacts:0,lastPlayer:null,lastTeam:null,finished:false,seen:[]};}

function rallyEvent(r,e){
 if(r.finished||!e||typeof e.id!=="string"||!e.id||r.seen.includes(e.id)||e.confirmed!==true)return {rally:r,decision:null};
 const q={...r,seen:[...r.seen,e.id]};
 const finish=(winner,reason)=>({rally:{...q,finished:true},decision:{winner,reason,eventId:e.id}});
 if(e.type==="touch"&&validTeam(e.team)&&Number.isInteger(e.player)&&e.player>=1&&e.player<=12){
  const n=q.team===e.team?q.contacts+1:1;
  if(q.lastTeam===e.team&&q.lastPlayer===e.player)return finish(other(e.team),"dois toques consecutivos");
  if(n>3)return finish(other(e.team),"quatro toques");
  return {rally:{...q,team:e.team,contacts:n,lastTeam:e.team,lastPlayer:e.player},decision:null};
 }
 if(e.type==="cross"&&validTeam(e.from)&&q.team===e.from)return {rally:{...q,team:other(e.from),contacts:0},decision:null};
 if(e.type==="ground"&&validTeam(e.side))return finish(other(e.side),"bola dentro");
 if(e.type==="out"&&validTeam(q.lastTeam))return finish(other(q.lastTeam),"bola fora");
 return {rally:q,decision:null};
}

function parseCommand(s){
 const t=s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[,!.?]/g," ").trim().replace(/\s+/g," ");
 const m=t.match(/^resenha (ponto|tira ponto|retira ponto) (?:do |da )?(azul|laranja|vermelho)$/);
 return m?{team:m[2]==="azul"?"blue":"orange",delta:m[1]==="ponto"?1:-1}:null;
}

module.exports={initialMatch,elapsedAt,move,newRally,rallyEvent,parseCommand};
