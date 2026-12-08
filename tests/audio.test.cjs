const {test}=require('node:test');
const assert=require('node:assert/strict');
const {restoreAudio,audioAllowed}=require('../src/audioPreferences');
const {initialMatch,move}=require('../src/engine');

test('defaults and existing speech setting migrate without enabling point announcements',()=>{
 const prefs=restoreAudio(null,false);
 assert.equal(prefs.point,false);
 assert.equal(prefs.setEnd,true);
 assert.equal(prefs.matchEnd,true);
 assert.equal(audioAllowed(prefs,'setEnd'),false);
 assert.equal(audioAllowed(prefs,'matchEnd'),false);
 assert.equal(audioAllowed(restoreAudio(null),'matchEnd'),true);
 const restored=restoreAudio(JSON.parse(JSON.stringify({...prefs,effects:true,music:true})),true);
 assert.equal(audioAllowed(restored,'music'),true);
 assert.equal(audioAllowed(restored,'effects'),true);
 assert.equal(audioAllowed({...restored,enabled:false},'music'),false);
});

test('match can be explicitly closed after a finished set without discarding scores',()=>{
 const match=initialMatch(1);
 assert.equal(move(match,{type:'finish'}),match);
 const set=move(match,{type:'score',team:'blue',delta:1,now:1});
 const closed=move(set,{type:'finish'});
 assert.equal(closed.finished,true);
 assert.equal(closed.scores.blue,1);
 assert.equal(move(closed,{type:'next'}),closed);
 assert.equal(move(closed,{type:'reset'}).finished,false);
 assert.equal(move(set,{type:'next'}).set,2);
});
