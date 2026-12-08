const defaults=Object.freeze({
 enabled:true,voice:true,opening:true,point:false,setEnd:true,matchEnd:true,effects:false,music:false,musicFile:null,
});

function restoreAudio(saved,legacyVoice){
 const result={...defaults,voice:typeof legacyVoice==='boolean'?legacyVoice:defaults.voice};
 for(const key of Object.keys(defaults)){
  if(typeof saved?.[key]==='boolean'&&typeof defaults[key]==='boolean')result[key]=saved[key];
 }
 if(typeof saved?.musicFile?.uri==='string'&&typeof saved.musicFile.name==='string')result.musicFile=saved.musicFile;
 return result;
}

function audioAllowed(prefs,category){
 if(!prefs.enabled)return false;
 if(category==='music'||category==='effects'||category==='matchEnd')return prefs[category];
 return prefs.voice&&(category==='preview'||prefs[category]===true);
}
module.exports={defaults,restoreAudio,audioAllowed};
