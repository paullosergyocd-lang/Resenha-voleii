const test=require('node:test');
const a=require('node:assert/strict');
const {initialCourt,validCourt,moveCorner,moveNet,classifyGround}=require('../src/court');
test('contorno válido e rejeição de cruzamento',()=>{const c=initialCourt();a.equal(validCourt(c),true);a.equal(validCourt({...c,corners:[c.corners[0],c.corners[2],c.corners[1],c.corners[3]]}),false);a.equal(moveCorner(c,0,{x:.95,y:.95}),c)});
test('regiões e incerteza na linha',()=>{const c=initialCourt();a.equal(classifyGround(c,{x:.3,y:.5}).region,'first');a.equal(classifyGround(c,{x:.7,y:.5}).region,'second');a.equal(classifyGround(c,{x:.5,y:.5}).requiresReview,true);a.equal(classifyGround(c,{x:.01,y:.01}).region,'outside');a.equal(classifyGround({...c,axis:'horizontal'},{x:.5,y:.3}).region,'first');a.equal(moveNet(c,0,{x:0,y:.18}).net[0],.1)});
