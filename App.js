import React, {useState,useEffect,useRef,useReducer} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,ScrollView,ImageBackground,Image,StatusBar,Alert,Switch,SafeAreaView,useWindowDimensions,AppState,Modal,Linking} from 'react-native';
import CourtCalibration from './components/CourtCalibration';
import Scoreboard from './components/Scoreboard';
import VideoGallery from './components/VideoGallery';
import {listVideos} from './src/videoStore';
import * as Speech from 'expo-speech';
import {useAudioPlayer} from 'expo-audio';
import {clips,samples} from './src/voiceBank';
import {ExpoSpeechRecognitionModule as Recognition,useSpeechRecognitionEvent} from 'expo-speech-recognition';
import * as ImagePicker from 'expo-image-picker';
import Storage from 'expo-sqlite/kv-store';
const {initialMatch,elapsedAt,move,parseCommand,rankPlayers,spokenTime,normalize}=require('./src/engine');
const defaultBackground=require('./assets/resenha-background.jpg');
const defaultTeams={blue:'Azul',orange:'Laranja'};
const palette=[['Azul','#1986EE'],['Laranja','#FF9B2F'],['Turquesa','#19D6D0'],['Vermelho','#E74C65'],['Verde','#58C96B'],['Roxo','#9973FF'],['Amarelo','#F8D34D'],['Branco','#E9E9E9']];
const defaultColors={blue:'Turquesa',orange:'Laranja'};
const colorFor=n=>palette.find(p=>p[0]===n)?.[1]||'#19D6D0';
const C={bg:'#06131E',panel:'#102634',turq:'#19D6D0',orange:'#FF9B2F',white:'#F2F8FA',muted:'#A8C5D0',red:'#B92340'};
const fmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function Btn({label,onPress,color=C.panel,disabled=false}){return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.btn,{backgroundColor:color,opacity:disabled?0.4:1}]}><Text style={s.btnText}>{label}</Text></TouchableOpacity>}
function Panel({title,children}){return <View style={s.panel}><Text style={s.label}>{title}</Text>{children}</View>}
export default function App(){
 const [match,dispatch]=useReducer(move,undefined,()=>initialMatch());
 const [tab,setTab]=useState('placar');
 const {width,height}=useWindowDimensions();const wide=width>height;
 const [teams,setTeams]=useState(defaultTeams);
 const [colors,setColors]=useState(defaultColors);
 const [details,setDetails]=useState(false);
 const [recording,setRecording]=useState(false),[videoRefresh,setVideoRefresh]=useState(0);
 const [cameraOrientation,setCameraOrientation]=useState(null);
 useEffect(()=>{listVideos().catch(()=>{});const sub=AppState.addEventListener('change',v=>{if(v==='active')listVideos().catch(()=>{})});return()=>sub.remove()},[]);
 const [listening,setListening]=useState(false);
 const [voiceEnabled,setVoiceEnabled]=useState(false);
 const wanted=useRef(false),restart=useRef(null),pending=useRef(0),lastHeard=useRef(null),speaking=useRef(false),lineSpoken=useRef(null);
 const player=useAudioPlayer(null,{updateInterval:100});
 const activeClip=useRef(null),clipTimer=useRef(null),speechToken=useRef(0);
 const cancelClip=()=>{clearTimeout(clipTimer.current);activeClip.current=null;try{player.pause()}catch(e){}speaking.current=false;};
 const finishClip=()=>{const a=activeClip.current;if(!a)return;cancelClip();a.done?.();};
 const playClip=(key,done,priority=false)=>{if(!clips[key]){done?.();return false;}if(speaking.current&&!priority)return false;cancelClip();speechToken.current++;try{Speech.stop();}catch(e){}speaking.current=true;activeClip.current={key,done,at:Date.now()};try{player.replace(clips[key]);player.play();clipTimer.current=setTimeout(finishClip,key.startsWith('lote_')?65000:12000);return true;}catch(e){finishClip();return false;}};
 useEffect(()=>{const sub=player.addListener('playbackStatusUpdate',status=>{if(activeClip.current&&Date.now()-activeClip.current.at>300&&(status.didJustFinish||status.error))finishClip();});return()=>{sub.remove();clearTimeout(clipTimer.current);};},[player]);
 const say=(text,done)=>{cancelClip();const token=++speechToken.current;speaking.current=true;const end=()=>{if(token===speechToken.current){speaking.current=false;done?.()}};Speech.speak(text,{language:'pt-BR',onDone:end,onStopped:end,onError:end});};
 const [names,setNames]=useState(Array(12).fill(''));
 const [voice,setVoice]=useState(true);
 const [bg,setBg]=useState(null);
 const [ready,setReady]=useState(false);
 const [now,setNow]=useState(Date.now());
 const [command,setCommand]=useState('');
 const [notice,setNotice]=useState('');
 const [calibration,setCalibration]=useState(null);
 const [presets,setPresets]=useState({});
 const orientation=wide?'horizontal':'vertical';
 useEffect(()=>{setCalibration(null)},[orientation]);
 const [swapped,setSwapped]=useState(false);
 const announced=useRef(null);
 useEffect(()=>{let alive=true;(async()=>{try{const raw=await Storage.getItem('resenha.settings.v1');if(raw&&alive){const x=JSON.parse(raw);if(Array.isArray(x.names)&&x.names.length===12)setNames(x.names);if(typeof x.voice==='boolean')setVoice(x.voice);if(x.bg)setBg(x.bg);if(x.teams?.blue&&x.teams?.orange)setTeams(x.teams);if(x.colors?.blue&&x.colors?.orange)setColors(x.colors);if(x.presets&&typeof x.presets==='object')setPresets(x.presets);}}catch(e){if(alive)setNotice('Não foi possível recuperar as configurações.');}finally{if(alive)setReady(true);}})();return()=>{alive=false};},[]);
 useEffect(()=>{if(ready)Storage.setItem('resenha.settings.v1',JSON.stringify({names,voice,bg,teams,colors,presets})).catch(()=>setNotice('Falha ao salvar as configurações.'));},[ready,names,voice,bg,teams,colors,presets]);
 useEffect(()=>{if(match.started===null)return;setNow(Date.now());const t=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(t);},[match.started]);
 const openedSet=useRef(null);
 const act=a=>{const t=Date.now();setNow(t);if(a.type==='reset')openedSet.current=null;if(a.type==='timer'&&match.started===null&&!match.winner&&openedSet.current!==match.set){openedSet.current=match.set;if(voice)playClip('abertura');}dispatch({...a,now:t})};
 const score=(team,delta,source='manual',reason='',player=null)=>act({type:'score',team,delta,source,reason,player});
 const athlete=n=>names[n-1]?.trim()||'Camisa '+n;
 const ranking=rankPlayers(match);
 useEffect(()=>{
  if(!match.winner)announced.current=null;
  const fresh=!!match.last&&match.last!==lineSpoken.current;
  if(fresh)lineSpoken.current=match.last;
  if(!voice)return;
  if(match.winner){const key=match.set+':'+match.winner;if(announced.current!==key){announced.current=key;const summary=teams[match.winner]+' venceu por '+match.scores[match.winner]+' a '+match.scores[match.winner==='blue'?'orange':'blue']+'. Tempo do set: '+spokenTime(match.elapsed)+'. Tempo total de jogo: '+spokenTime(match.elapsed+match.history.reduce((v,h)=>v+h.elapsed,0))+'. '+(ranking.length?'Destaques do set: '+ranking.map((x,i)=>(i+1)+'º, '+athlete(x.player)+', '+x.points+(x.points===1?' ponto':' pontos')).join('. ')+'.':'');playClip('fim',()=>say(summary),true);}return;}
  if(!fresh)return;
  if(match.last.delta===1){if(match.last.reason==='bola na linha'){playClip('linha');return;}
   const t=match.last.team;if(normalize(teams[t])===normalize(defaultTeams[t]))playClip(t==='blue'?'azul':'laranja');else if(!speaking.current)say('Ponto para '+teams[t]+'.');
  }
 },[match,voice,teams,names]);
 const stopVoice=()=>{wanted.current=false;pending.current=0;clearTimeout(restart.current);setVoiceEnabled(false);setListening(false);try{Recognition.abort()}catch(e){}};
 const begin=()=>{try{Recognition.start({lang:'pt-BR',interimResults:false,continuous:true,maxAlternatives:1,requiresOnDeviceRecognition:true});}catch(e){wanted.current=false;setVoiceEnabled(false);setNotice('Não foi possível iniciar o microfone.');}};
 const startVoice=async()=>{try{const p=await Recognition.requestPermissionsAsync();if(!p.granted){setNotice('Autorize o microfone nos ajustes do Android.');Alert.alert('Microfone não autorizado','Permita o microfone para usar os comandos Resenha.',[{text:'Cancelar',style:'cancel'},{text:'Abrir ajustes',onPress:()=>Linking.openSettings()}]);return;}wanted.current=true;setVoiceEnabled(true);setNotice('Diga: Resenha, ponto time azul. Reconhecimento local; pode exigir pacote de português.');begin();}catch(e){setNotice('Reconhecimento indisponível.');}};
 const submitCommand=(value,source='comando')=>{const normalized=normalize(value);if(!normalized)return;if(source==='voz'&&!normalized.startsWith('resenha ')&&normalized!=='resenha'){if(Date.now()>pending.current)return;if(speaking.current)return;value='Resenha, ponto '+normalized.replace(/^(?:para o |para a |time |equipe )/,'');}
 if(/^(resenha|resenha (?:marca|marcar|registre|registra)(?: (?:esse|o))? ponto|resenha ponto)$/.test(normalize(value))){pending.current=Date.now()+10000;setNotice('Para qual time? Diga o nome ou a cor.');say('Para qual time?',()=>{pending.current=Date.now()+8000});return;}
 const parsed=parseCommand(value,teams,colors);if(!parsed){if(normalized.startsWith('resenha')||source!=='voz')setNotice('Comando não reconhecido. Diga: Resenha, ponto time azul.');return;}pending.current=0;
 if((parsed.delta===1&&match.winner)||(parsed.delta===-1&&match.scores[parsed.team]===0)){setNotice('Comando não aplicado: confira o placar.');return;}score(parsed.team,parsed.delta,source);setNotice('Comando aplicado: '+teams[parsed.team]);setCommand('');};
 useSpeechRecognitionEvent('start',()=>setListening(true));
 useSpeechRecognitionEvent('end',()=>{setListening(false);clearTimeout(restart.current);if(wanted.current)restart.current=setTimeout(()=>{if(wanted.current)begin()},600)});
 useSpeechRecognitionEvent('error',e=>{setListening(false);if(!wanted.current)return;if(['no-speech','speech-timeout'].includes(e.error))return;wanted.current=false;setVoiceEnabled(false);clearTimeout(restart.current);setNotice('Microfone: '+(e.message||e.error)+'. Verifique o reconhecimento offline em português no Android.');});
 useSpeechRecognitionEvent('result',e=>{if(!wanted.current||speaking.current||!e.isFinal)return;const value=e.results?.[0]?.transcript;if(!value)return;const key=normalize(value),t=Date.now();if(lastHeard.current?.key===key&&t-lastHeard.current.at<1500)return;lastHeard.current={key,at:t};submitCommand(value,'voz');});
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active'){cancelClip();speechToken.current++;Speech.stop();wanted.current=false;pending.current=0;clearTimeout(restart.current);try{Recognition.abort()}catch(e){}setVoiceEnabled(false);setListening(false);}});return()=>{sub.remove();wanted.current=false;clearTimeout(restart.current);try{Recognition.abort()}catch(e){}Speech.stop();}},[]);
 const pick=async()=>{try{const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.55,base64:true});if(!result.canceled&&result.assets[0]?.base64)setBg('data:image/jpeg;base64,'+result.assets[0].base64)}catch(e){Alert.alert('Fundo','Não foi possível selecionar a imagem.')}};
 const changeTab=t=>{if(recording&&t!==tab){Alert.alert('Gravação em andamento','Pare a gravação antes de trocar de tela.');return;}if(t!==tab)setCalibration(null);setTab(t)};
 const saveCalibration=v=>{setCalibration(v);if(v)setPresets(old=>({...old,[orientation]:v}));};
 return <ImageBackground source={bg?{uri:bg}:defaultBackground} resizeMode="cover" blurRadius={tab==='placar'?3:0} style={s.root}>
 <StatusBar hidden={tab==='placar'} barStyle="light-content"/><SafeAreaView style={[s.safe,{paddingTop:tab==='placar'?0:StatusBar.currentHeight||0},wide&&{paddingLeft:22,paddingRight:22}]}>
 <View style={[s.header,wide&&{flexDirection:'row'}]}>
 <View style={[s.brand,wide&&{paddingHorizontal:8,paddingVertical:3}]}><Image source={require("./assets/resenha-wordmark.png")} resizeMode="contain" accessibilityLabel="Resenha Vôlei" style={{width:wide?156:202,height:wide?32:43}}/></View>
 <View style={[s.nav,wide&&{flex:1}]}>{[['placar','PLACAR'],['jogadores','ATLETAS'],['camera','CÂMERA'],['galeria','VÍDEOS'],['ajustes','AJUSTES']].map(([key,label])=><TouchableOpacity accessibilityRole="tab" accessibilityState={{selected:tab===key}} key={key} onPress={()=>changeTab(key)} style={[s.navItem,wide&&{paddingVertical:8},tab===key&&{borderBottomColor:C.turq}]}><Text numberOfLines={1} style={[s.navText,tab===key&&{color:C.turq}]}>{label}</Text></TouchableOpacity>)}</View>
 </View>
 {tab==='placar'?<Scoreboard match={match} teams={teams} colors={{blue:colorFor(colors.blue),orange:colorFor(colors.orange)}} elapsed={fmt(elapsedAt(match,now))} total={fmt(elapsedAt(match,now)+match.history.reduce((v,h)=>v+h.elapsed,0))} score={score} onTimer={()=>act({type:'timer'})} onNext={()=>act({type:'next'})} names={names} voiceEnabled={voiceEnabled} listening={listening} onVoice={voiceEnabled?stopVoice:startVoice} onDetails={()=>setDetails(true)}/>:tab==='camera'?<CourtCalibration key={recording?(cameraOrientation||orientation):orientation} saved={presets[recording?(cameraOrientation||orientation):orientation]} onSave={saveCalibration} teams={teams} colors={{blue:colorFor(colors.blue),orange:colorFor(colors.orange)}} swapped={swapped} onSwap={()=>setSwapped(v=>!v)} names={names} onRoster={()=>changeTab('jogadores')} onRecording={v=>{if(v)setCameraOrientation(orientation);setRecording(v)}} onRecorded={()=>setVideoRefresh(v=>v+1)} match={match} score={score} onVoice={voiceEnabled?stopVoice:startVoice} voiceEnabled={voiceEnabled} stopVoice={stopVoice} onGallery={()=>changeTab('galeria')}/>:tab==='galeria'?<VideoGallery refresh={videoRefresh}/>:<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
 {tab==='jogadores'&&<><Panel title="CADASTRO LOCAL • 12 ATLETAS"><Text style={s.help}>Números 1–6 equipe 1; 7–12 equipe 2. Os nomes ficam neste dispositivo.</Text>{names.map((name,i)=><View key={i} style={s.row}><Text style={[s.number,{color:colorFor(colors[i<6?'blue':'orange'])}]}>#{String(i+1).padStart(2,'0')}</Text><TextInput style={[s.input,{flex:1}]} placeholder={'Nome do atleta '+(i+1)} placeholderTextColor={C.muted} value={name} maxLength={70} onChangeText={v=>setNames(old=>old.map((n,j)=>j===i?v:n))}/></View>)}</Panel></>}
 {tab==='ajustes'&&<><Panel title="META DE PONTOS"><Text style={s.help}>Ajuste antes de registrar pontos.</Text><View style={s.row}><Btn label="−" onPress={()=>act({type:'target',value:match.target-1})}/><Text style={s.big}>{match.target}</Text><Btn label="+" onPress={()=>act({type:'target',value:match.target+1})}/></View></Panel>
 <Panel title="EQUIPES EDITÁVEIS">{['blue','orange'].map(t=><View key={t} style={{gap:6}}><Text style={s.help}>Equipe {t==='blue'?'1':'2'}</Text><TextInput style={s.input} value={teams[t]} maxLength={24} onChangeText={v=>setTeams(old=>({...old,[t]:v}))} onBlur={()=>setTeams(old=>({...old,[t]:old[t].trim()||defaultTeams[t]}))}/><View style={[s.row,{flexWrap:'wrap'}]}>{palette.map(([n,c])=><TouchableOpacity accessibilityLabel={n} key={n} onPress={()=>setColors(old=>({...old,[t]:n}))} style={{width:32,height:32,borderRadius:16,backgroundColor:c,borderWidth:colors[t]===n?3:0,borderColor:'#FFFFFF'}}/>)}</View><Text style={s.help}>Cor: {colors[t]}</Text></View>)}</Panel><Panel title="LOCUTOR INTELIGENTE"><View style={s.row}><Text style={[s.help,{flex:1}]}>Locutor Resenha: abertura, pontos, linha e fim de set</Text><Switch value={voice} onValueChange={v=>{setVoice(v);if(!v){cancelClip();speechToken.current++;Speech.stop();}}}/></View><Text style={s.help}>Voz de teste Felipe Leão • elevenlabs.io • uso não comercial. Frases fixas offline; nomes e resultados variáveis usam a voz do Android.</Text><Btn label="OUVIR LOCUTOR" onPress={()=>playClip("abertura",null,true)}/><Btn label="PARAR ÁUDIO" onPress={()=>cancelClip()}/>{samples.map(([key,label])=><Btn key={key} label={"▶ "+label} onPress={()=>playClip(key,null,true)}/>)}</Panel>
 <Panel title="VISUAL"><Btn label="ESCOLHER FOTO DA GALERIA" onPress={pick}/><Btn label="RESTAURAR FUNDO RESENHA" onPress={()=>setBg(null)}/></Panel>
 <Panel title="PARTIDA"><Btn label="REINICIAR PARTIDA" color={C.red} onPress={()=>Alert.alert('Reiniciar?','O placar e histórico desta sessão serão apagados.',[{text:'Cancelar',style:'cancel'},{text:'Reiniciar',style:'destructive',onPress:()=>act({type:'reset'})}])}/></Panel></>}
 <Text style={s.footer}>Criado por Michele Taiane  •  Versão 0.6.3</Text>
 </ScrollView>}
 <Modal visible={details} transparent animationType="fade" onRequestClose={()=>setDetails(false)}><View style={s.modalBackdrop}><View style={s.modalBody}><View style={s.row}><Text style={[s.label,{flex:1}]}>DETALHES DA PARTIDA</Text><Btn label="FECHAR" onPress={()=>setDetails(false)}/></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:10,paddingBottom:8}}>
 <Panel title="COMANDO DE VOZ"><Text style={s.help}>{listening?'Microfone ouvindo: Resenha…':voiceEnabled?'Reconectando microfone…':'Ative o microfone para falar comandos com Resenha.'}</Text><Btn label={voiceEnabled?'DESATIVAR MICROFONE':'ATIVAR MICROFONE'} color={voiceEnabled?C.red:'#087F78'} onPress={voiceEnabled?stopVoice:startVoice}/><TextInput value={command} onChangeText={setCommand} placeholder="Resenha, ponto time azul" placeholderTextColor={C.muted} style={s.input}/><Btn label="APLICAR TEXTO" onPress={()=>submitCommand(command)}/>{!!notice&&<Text style={s.help}>{notice}</Text>}</Panel>
 <Panel title="TOP 3 DO SET">{ranking.length?ranking.map((r,i)=><Text key={r.player} style={s.help}>{i+1}º • {athlete(r.player)} • camisa {r.player} • {r.points} ponto(s)</Text>):<Text style={s.help}>Nenhum ponto atribuído a atleta. Use Autor no placar antes de registrar um ponto.</Text>}</Panel>
 <Panel title="QUADRA"><Text style={s.help}>{calibration?'Enquadramento confirmado nesta sessão. IA visual ainda indisponível.':'Enquadre e confirme a quadra na aba câmera.'}</Text><Btn label="AJUSTAR CÂMERA" onPress={()=>{setDetails(false);changeTab('camera')}}/></Panel><Panel title="HISTÓRICO">{match.history.length?match.history.map(h=><Text key={h.set} style={s.help}>Set {h.set}   {h.scores.blue} × {h.scores.orange}   •   {fmt(h.elapsed)}{h.ranking?.length?' • '+h.ranking.map(r=>athlete(r.player)+': '+r.points).join(', '):''}</Text>):<Text style={s.help}>Nenhum set concluído e arquivado.</Text>}</Panel>

 <Text style={s.footer}>Criado por Michele Taiane  •  Versão 0.6.3</Text>
 </ScrollView></View></View></Modal>
 </SafeAreaView></ImageBackground>;
}
const s=StyleSheet.create({header:{backgroundColor:'#06131E',alignItems:'stretch'},modalBackdrop:{flex:1,backgroundColor:'rgba(0,0,0,.76)',alignItems:'center',justifyContent:'center',padding:12},modalBody:{width:'100%',maxWidth:620,maxHeight:'90%',backgroundColor:'#102634',borderRadius:16,padding:12,gap:8},root:{flex:1,backgroundColor:C.bg},safe:{flex:1,backgroundColor:'rgba(3,13,22,0.64)',paddingTop:StatusBar.currentHeight||0},brand:{padding:5,alignItems:'center',justifyContent:'center'},eyebrow:{color:C.muted,fontSize:10,letterSpacing:2,fontWeight:'700'},title:{color:C.white,fontSize:33,fontWeight:'900',fontStyle:'italic',marginTop:5},slogan:{color:C.orange,fontSize:11,fontWeight:'800',letterSpacing:1.4,marginTop:4},nav:{flexDirection:'row',backgroundColor:'rgba(6,19,30,0.96)'},navItem:{flex:1,alignItems:'center',paddingVertical:12,borderBottomWidth:3,borderBottomColor:'transparent'},navText:{color:C.muted,fontWeight:'800',fontSize:11},content:{padding:16,paddingBottom:40,gap:12},panel:{backgroundColor:'rgba(9,29,42,0.88)',borderColor:'#24515D',borderWidth:1,borderRadius:15,padding:14,gap:10},label:{color:C.turq,fontWeight:'900',fontSize:12,letterSpacing:1,textAlign:'center'},timer:{color:C.white,fontSize:48,fontWeight:'900',fontVariant:['tabular-nums'],textAlign:'center'},row:{flexDirection:'row',gap:8,alignItems:'center'},btn:{flexGrow:1,padding:12,borderRadius:8,alignItems:'center'},btnText:{color:C.white,fontWeight:'800',fontSize:12,textAlign:'center'},team:{flex:1,borderWidth:1.5,borderRadius:15,padding:12,backgroundColor:'rgba(9,29,42,0.93)',gap:8},score:{color:C.white,fontSize:68,fontWeight:'900',textAlign:'center'},big:{color:C.white,fontSize:24,fontWeight:'900',textAlign:'center'},help:{color:C.muted,fontSize:13,lineHeight:19},input:{color:C.white,backgroundColor:'#193743',borderRadius:8,padding:10,minHeight:44},number:{fontSize:19,fontWeight:'900',width:42},camera:{height:260,borderRadius:10,overflow:'hidden',backgroundColor:C.bg},marker:{position:'absolute',width:20,height:20,borderRadius:10,backgroundColor:C.orange,alignItems:'center',justifyContent:'center'},markerText:{color:C.bg,fontWeight:'900',fontSize:11},footer:{color:C.muted,fontSize:10,textAlign:'center',marginTop:12}});
