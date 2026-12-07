function clamp(x,min=0,max=1){return Math.max(min,Math.min(max,x));}

function initialCourt(){return {corners:[{x:.13,y:.18},{x:.87,y:.18},{x:.94,y:.85},{x:.06,y:.85}],axis:"vertical",net:[.5,.5]};}

function cross(a,b,c){return (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);}

function validCourt(c){const p=c?.corners;if(!Array.isArray(p)||p.length!==4||!p.every(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.x<=1&&v.y>=0&&v.y<=1))return false;if(!["vertical","horizontal"].includes(c.axis)||!Array.isArray(c.net)||c.net.length!==2||!c.net.every(v=>Number.isFinite(v)&&v>=.1&&v<=.9))return false;return p.every((v,i)=>cross(v,p[(i+1)%4],p[(i+2)%4])>.006)&&p.reduce((s,v,i)=>s+v.x*p[(i+1)%4].y-v.y*p[(i+1)%4].x,0)>.12;}

function lerp(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};}

function netEdges(c){const p=c.corners;return c.axis==="vertical"?[[p[0],p[1]],[p[3],p[2]]]:[[p[0],p[3]],[p[1],p[2]]];}

function netEnds(c){return netEdges(c).map(([a,b],i)=>lerp(a,b,c.net[i]));}

function moveCorner(c,i,p){const corners=c.corners.map((v,j)=>j===i?{x:clamp(p.x),y:clamp(p.y)}:v);const n={...c,corners};return validCourt(n)?n:c;}

function moveNet(c,i,p){const [a,b]=netEdges(c)[i],dx=b.x-a.x,dy=b.y-a.y;const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy),.1,.9);return {...c,net:c.net.map((v,j)=>j===i?t:v)};}

function classifyGround(c,p,tolerance=.008){if(!validCourt(c)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return {region:"unknown"};const signed=(a,b)=>cross(a,b,p)/Math.hypot(b.x-a.x,b.y-a.y);const distances=c.corners.map((a,i)=>signed(a,c.corners[(i+1)%4]));if(distances.some(d=>d< -tolerance))return {region:"outside"};const [a,b]=netEnds(c),d=signed(a,b);if(Math.abs(d)<=tolerance||distances.some(v=>Math.abs(v)<=tolerance))return {region:"boundary",requiresReview:true};const first=c.axis==="vertical"?d>0:d<0;return {region:first?"first":"second"};}
module.exports={initialCourt,validCourt,netEnds,moveCorner,moveNet,classifyGround};
