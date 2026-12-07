import * as FS from 'expo-file-system/legacy';
import {requireOptionalNativeModule} from 'expo';
import * as Sharing from 'expo-sharing';
const native=requireOptionalNativeModule('ResenhaVideo');
const ROOT=FS.documentDirectory+'resenha-videos/';
export const RETENTION=7*24*60*60*1000;
export async function init(){await FS.makeDirectoryAsync(ROOT,{intermediates:true});}
export async function listVideos(now=Date.now()){
 await init();const result=[];
 for(const id of await FS.readDirectoryAsync(ROOT)){
  if(!/^\d+-[a-z0-9]+$/.test(id))continue;
  const dir=ROOT+id+'/';const meta=dir+'info.json';
  try{const item=JSON.parse(await FS.readAsStringAsync(meta));if(item.expiresAt<=now){await FS.deleteAsync(dir,{idempotent:true});continue;}const info=await FS.getInfoAsync(dir+'partida.mp4');if(info.exists)result.push({...item,id,uri:dir+'partida.mp4',size:info.size||0});}
  catch(e){console.warn('Resenha: arquivo não indexado',id);}
 }
 return result.sort((a,b)=>b.createdAt-a.createdAt);
}
export async function saveRecording(uri,createdAt,endedAt,marks,teams,orientation){
 await init();const id=createdAt+'-'+Math.random().toString(36).slice(2,9);const dir=ROOT+id+'/';await FS.makeDirectoryAsync(dir,{intermediates:true});
 const dest=dir+'partida.mp4';await FS.moveAsync({from:uri,to:dest});
 const info=await FS.getInfoAsync(dest);if(!info.exists||!info.size)throw Error('Vídeo vazio');
 let duration=Math.max(0,(endedAt-createdAt)/1000);try{if(native)duration=await native.duration(dest);}catch(e){}
 const item={createdAt,expiresAt:endedAt+RETENTION,duration,marks:marks.filter(m=>m.seconds>=0&&m.seconds<=duration+1).slice(0,500),teams,orientation};
 await FS.writeAsStringAsync(dir+'info.json',JSON.stringify(item));return {...item,id,uri:dest,size:info.size};
}
export async function deleteVideo(item){if(!/^\d+-[a-z0-9]+$/.test(item.id))throw Error('Vídeo inválido');await FS.deleteAsync(ROOT+item.id+'/',{idempotent:true});}
export async function shareVideo(uri){if(!await Sharing.isAvailableAsync())throw Error('Compartilhamento indisponível');await Sharing.shareAsync(uri,{mimeType:'video/mp4',dialogTitle:'Compartilhar Resenha Vôlei'});}
export async function saveExternal(uri,title){if(!native)throw Error('Exportação disponível no Android desta versão');return native.saveToGallery(uri,title);}
export async function makeClip(item,mark){
 if(!native)throw Error('Recorte disponível no Android desta versão');
 const start=Math.max(0,Math.min(item.duration,mark.seconds)-12),end=Math.min(item.duration,mark.seconds+3);
 if(end-start<.2)throw Error('Trecho muito curto');
 const target=ROOT+item.id+'/destaque-'+Math.round(mark.seconds*1000)+'.mp4';
 const info=await FS.getInfoAsync(target);if(info.exists&&info.size)return target;
 try{await native.trim(item.uri,target,start,end);return target;}catch(e){await FS.deleteAsync(target,{idempotent:true});throw e;}
}
