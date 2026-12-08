import {useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {setAudioModeAsync,useAudioPlayer} from 'expo-audio';
import {getDocumentAsync} from 'expo-document-picker';
import * as FS from 'expo-file-system/legacy';
import {clips} from './voiceBank';

const {defaults,restoreAudio,audioAllowed}=require('./audioPreferences');
const sources={
 ...clips,
 signal:require('../assets/point-signal.wav'),
 matchSignal:require('../assets/match-signal.wav'),
};

export function useMatchAudio(available,speaking){
 const [prefs,setPrefs]=useState(defaults);
 const [foreground,setForeground]=useState(AppState.currentState==='active');
 const clip=useAudioPlayer(null,{updateInterval:100});
 const music=useAudioPlayer(prefs.musicFile?.uri??null);
 const active=useRef(null);
 const timeout=useRef(null);
 const choosing=useRef(false);
 const musicWanted=available&&foreground&&!!prefs.musicFile&&audioAllowed(prefs,'music');

 const musicAllowed=useRef(false);
 musicAllowed.current=musicWanted;

 function stop(){
  clearTimeout(timeout.current);
  active.current=null;
  speaking.current=false;
  try{clip.pause();}catch{}
 }

 function resumeMusic(){
  if(musicAllowed.current&&!active.current){
   music.loop=true;
   music.play();
  }
 }

 function play(category,key,priority=false){
  if(!sources[key]||!foreground||!available||!audioAllowed(prefs,category))return false;
  if(active.current&&!priority)return false;
  stop();
  music.pause();
  try{
   active.current={category};
   speaking.current=true;
   clip.replace(sources[key]);
   clip.play();
   timeout.current=setTimeout(()=>{stop();resumeMusic();},key.startsWith('lote_')?90000:12000);
   return true;
  }catch{
   stop();
   resumeMusic();
   return false;
  }
 }

 useEffect(()=>{
  const sub=AppState.addEventListener('change',state=>{
   setForeground(state==='active');
   if(state!=='active'){musicAllowed.current=false;stop();music.pause();}
  });
  return ()=>sub.remove();
 },[clip,music]);

 useEffect(()=>{
  if(active.current&&(!foreground||!available||!audioAllowed(prefs,active.current.category)))stop();
  if(musicWanted)resumeMusic();
  else music.pause();
 },[foreground,available,prefs,musicWanted,music]);

 useEffect(()=>{
  const sub=clip.addListener('playbackStatusUpdate',status=>{
   if(active.current&&(status.didJustFinish||status.error)){stop();resumeMusic();}
  });
  return ()=>sub.remove();
 },[clip,music,musicWanted]);

 useEffect(()=>{
  setAudioModeAsync({interruptionMode:'doNotMix',shouldPlayInBackground:false,playsInSilentMode:true}).catch(()=>{});
  return ()=>clearTimeout(timeout.current);
 },[]);

 async function chooseMusic(){
  if(choosing.current)return;
  choosing.current=true;
  try{
   const selection=await getDocumentAsync({type:'audio/*',copyToCacheDirectory:true});
   if(selection.canceled)return;
   const file=selection.assets[0];
   const uri=FS.documentDirectory+'resenha-music-'+Date.now()+'-'+file.name.replace(/[^a-z0-9.]/gi,'_');
   await FS.copyAsync({from:file.uri,to:uri});
   music.pause();
   const oldFile=prefs.musicFile?.uri;
   setPrefs(previous=>({...previous,musicFile:{uri,name:file.name}}));
   if(oldFile?.startsWith(FS.documentDirectory+'resenha-music-')){
    FS.deleteAsync(oldFile,{idempotent:true}).catch(()=>{});
   }
  }finally{choosing.current=false;}
 }

 return {
  prefs,play,chooseMusic,
  stop:()=>{stop();resumeMusic();},
  toggle:(key,value)=>setPrefs(previous=>({...previous,[key]:value})),
  restore:(saved,legacy)=>setPrefs(restoreAudio(saved,legacy)),
 };
}
