import React, {useState,useEffect,useRef,useReducer} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,ScrollView,ImageBackground,StatusBar,Alert,Switch,SafeAreaView,useWindowDimensions,AppState} from 'react-native';
import {CameraView,useCameraPermissions} from 'expo-camera';
import * as Speech from 'expo-speech';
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
const anchors=['Canto próximo esquerdo','Canto próximo direito','Canto distante direito','Canto distante esquerdo','Extremo esquerdo da faixa da rede','Extremo direito da faixa da rede'];
const fmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function Btn({label,onPress,color=C.panel,disabled=false}){return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.btn,{backgroundColor:color,opacity:disabled?0.4:1}]}><Text style={s.btnText}>{label}</Text></TouchableOpacity>}
function Panel({title,children}){return <View style={s.panel}><Text style={s.label}>{title}</Text>{children}</View>}
export default function App(){
 const [match,dispatch]=useReducer(move,undefined,()=>initialMatch());
 const [tab,setTab]=useState('placar');
 const {width,height}=useWindowDimensions();const wide=width>height;
 const [teams,setTeams]=useState(defaultTeams);
 const [colors,setColors]=useState(defaultColors);
 const [selected,setSelected]=useState({blue:null,orange:null});
 const [listening,setListening]=useState(false);
 const [voiceEnabled,setVoiceEnabled]=useState(false);
 const wanted=useRef(false),restart=useRef(null),pending=useRef(0),lastHeard=useRef(null),speaking=useRef(false),lineSpoken=useRef(null);
 const say=(text,done)=>{speaking.current=true;Speech.speak(text,{language:'pt-BR',onDone:()=>{speaking.current=false;done?.()},onStopped:()=>{speaking.current=false;done?.()},onError:()=>{speaking.current=false;done?.()}})};
 const [names,setNames]=useState(Array(12).fill(''));
 const [voice,setVoice]=useState(true);
 const [bg,setBg]=useState(null);
 const [ready,setReady]=useState(false);
 const [now,setNow]=useState(Date.now());
 const [command,setCommand]=useState('');
 const [notice,setNotice]=useState('');
 const [permission,requestPermission]=useCameraPermissions();
 const [points,setPoints]=useState([]);
 const [size,setSize]=useState({width:0,height:0});
 const [cameraReady,setCameraReady]=useState(false);
 const [swapped,setSwapped]=useState(false);
 const announced=useRef(null);
 useEffect(()=>{let alive=true;(async()=>{try{const raw=await Storage.getItem('resenha.settings.v1');if(raw&&alive){const x=JSON.parse(raw);if(Array.isArray(x.names)&&x.names.length===12)setNames(x.names);if(typeof x.voice==='boolean')setVoice(x.voice);if(x.bg)setBg(x.bg);if(x.teams?.blue&&x.teams?.orange)setTeams(x.teams);if(x.colors?.blue&&x.colors?.orange)setColors(x.colors);}}catch(e){if(alive)setNotice('Não foi possível recuperar as configurações.');}finally{if(alive)setReady(true);}})();return()=>{alive=false};},[]);
 useEffect(()=>{if(ready)Storage.setItem('resenha.settings.v1',JSON.stringify({names,voice,bg,teams,colors})).catch(()=>setNotice('Falha ao salvar as configurações.'));},[ready,names,voice,bg,teams,colors]);
 useEffect(()=>{if(match.started===null)return;setNow(Date.now());const t=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(t);},[match.started]);
 const act=a=>{const t=Date.now();setNow(t);dispatch({...a,now:t})};
 const score=(team,delta,source='manual',reason='',player=null)=>act({type:'score',team,delta,source,reason,player});
 const athlete=n=>names[n-1]?.trim()||'Camisa '+n;
 const ranking=rankPlayers(match);
 useEffect(()=>{
  if(!match.winner)announced.current=null;
  let message='';
  if(match.last&&match.last!==lineSpoken.current){lineSpoken.current=match.last;if(voice&&match.last.delta===1&&match.last.reason==='bola na linha')message='Bola na linha! Ponto válido para '+teams[match.last.team]+'. ';}
  if(match.winner){const key=match.set+':'+match.winner;if(announced.current!==key){announced.current=key;if(voice)message+='Fim de set! '+teams[match.winner]+' venceu por '+match.scores[match.winner]+' a '+match.scores[match.winner==='blue'?'orange':'blue']+'. Tempo do set: '+spokenTime(match.elapsed)+'. Tempo total de jogo: '+spokenTime(match.elapsed+match.history.reduce((v,h)=>v+h.elapsed,0))+'. '+(ranking.length?'Destaques do set: '+ranking.map((x,i)=>(i+1)+'º, '+athlete(x.player)+', '+x.points+(x.points===1?' ponto':' pontos')).join('. ')+'.':'');}}
  if(message)say(message);
 },[match,voice,teams,names]);
 const stopVoice=()=>{wanted.current=false;pending.current=0;clearTimeout(restart.current);setVoiceEnabled(false);setListening(false);try{Recognition.abort()}catch(e){}};
 const begin=()=>{try{Recognition.start({lang:'pt-BR',interimResults:false,continuous:true,maxAlternatives:1,requiresOnDeviceRecognition:true});}catch(e){wanted.current=false;setVoiceEnabled(false);setNotice('Não foi possível iniciar o microfone.');}};
 const startVoice=async()=>{try{const p=await Recognition.requestPermissionsAsync();if(!p.granted){setNotice('Autorize o microfone nos ajustes do Android.');return;}wanted.current=true;setVoiceEnabled(true);setNotice('Diga: Resenha, ponto time azul. Reconhecimento local; pode exigir pacote de português.');begin();}catch(e){setNotice('Reconhecimento indisponível.');}};
 const submitCommand=(value,source='comando')=>{const normalized=normalize(value);if(!normalized)return;if(source==='voz'&&!normalized.startsWith('resenha ')&&normalized!=='resenha'){if(Date.now()>pending.current)return;if(speaking.current)return;value='Resenha, ponto '+normalized.replace(/^(?:para o |para a |time |equipe )/,'');}
 if(/^(resenha|resenha (?:marca|marcar|registre|registra)(?: (?:esse|o))? ponto|resenha ponto)$/.test(normalize(value))){pending.current=Date.now()+10000;setNotice('Para qual time? Diga o nome ou a cor.');say('Para qual time?',()=>{pending.current=Date.now()+8000});return;}
 const parsed=parseCommand(value,teams,colors);if(!parsed){if(normalized.startsWith('resenha')||source!=='voz')setNotice('Comando não reconhecido. Diga: Resenha, ponto time azul.');return;}pending.current=0;
 if((parsed.delta===1&&match.winner)||(parsed.delta===-1&&match.scores[parsed.team]===0)){setNotice('Comando não aplicado: confira o placar.');return;}score(parsed.team,parsed.delta,source);setNotice('Comando aplicado: '+teams[parsed.team]);setCommand('');};
 useSpeechRecognitionEvent('start',()=>setListening(true));
 useSpeechRecognitionEvent('end',()=>{setListening(false);clearTimeout(restart.current);if(wanted.current)restart.current=setTimeout(()=>{if(wanted.current)begin()},600)});
 useSpeechRecognitionEvent('error',e=>{setListening(false);if(!wanted.current)return;if(['no-speech','speech-timeout'].includes(e.error))return;wanted.current=false;setVoiceEnabled(false);clearTimeout(restart.current);setNotice('Microfone: '+(e.message||e.error)+'. Verifique o reconhecimento offline em português no Android.');});
 useSpeechRecognitionEvent('result',e=>{if(!wanted.current||speaking.current||!e.isFinal)return;const value=e.results?.[0]?.transcript;if(!value)return;const key=normalize(value),t=Date.now();if(lastHeard.current?.key===key&&t-lastHeard.current.at<1500)return;lastHeard.current={key,at:t};submitCommand(value,'voz');});
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active'){wanted.current=false;pending.current=0;clearTimeout(restart.current);try{Recognition.abort()}catch(e){}setVoiceEnabled(false);setListening(false);}});return()=>{sub.remove();wanted.current=false;clearTimeout(restart.current);try{Recognition.abort()}catch(e){}Speech.stop();}},[]);
 const pick=async()=>{try{const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.55,base64:true});if(!result.canceled&&result.assets[0]?.base64)setBg('data:image/jpeg;base64,'+result.assets[0].base64)}catch(e){Alert.alert('Fundo','Não foi possível selecionar a imagem.')}};
 const mark=e=>{if(!cameraReady||points.length>=6||!size.width||!size.height)return;const {locationX,locationY}=e.nativeEvent;setPoints(old=>[...old,{x:Math.max(0,Math.min(1,locationX/size.width)),y:Math.max(0,Math.min(1,locationY/size.height))}]);};
 const changeTab=t=>{if(t==='camera'&&tab!=='camera')setCameraReady(false);setTab(t)};
 return <ImageBackground source={bg?{uri:bg}:defaultBackground} resizeMode="cover" style={s.root}>
 <StatusBar barStyle="light-content"/><SafeAreaView style={s.safe}>
 <View style={[s.brand,wide&&{padding:4}]}><Text style={[s.title,wide&&{fontSize:23}]}>RESENHA <Text style={{color:C.turq}}>VÔLEI</Text></Text><Text style={s.slogan}>SAQUE, BLOQUEIO E RESENHA!</Text></View>
 <View style={s.nav}>{[['placar','PLACAR'],['jogadores','ATLETAS'],['camera','CÂMERA'],['ajustes','AJUSTES']].map(([key,label])=><TouchableOpacity key={key} onPress={()=>changeTab(key)} style={[s.navItem,tab===key&&{borderBottomColor:C.turq}]}><Text style={[s.navText,tab===key&&{color:C.turq}]}>{label}</Text></TouchableOpacity>)}</View>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
 {tab==='placar'&&<>
 <View style={wide?{flexDirection:'row',gap:12,alignItems:'flex-start'}:null}><View style={wide?{flex:1}:null}><Panel title={'SET '+match.set+'   •   META '+match.target}>
 <Text style={[s.timer,wide&&{fontSize:32}]}>{fmt(elapsedAt(match,now))}</Text><Text style={s.help}>Total: {fmt(elapsedAt(match,now)+match.history.reduce((v,h)=>v+h.elapsed,0))}</Text><View style={s.row}><Btn label={match.started===null?'▶ INICIAR':'Ⅱ PAUSAR'} onPress={()=>act({type:'timer'})} color="#087F78" disabled={!!match.winner}/></View>
 </Panel>
 </View><View style={wide?{flex:2}:null}><View style={s.row}>{['blue','orange'].map(t=><View key={t} style={[s.team,{borderColor:colorFor(colors[t])}]}><Text style={[s.label,{color:colorFor(colors[t])}]}>{teams[t].toUpperCase()}</Text><Text style={[s.score,wide&&{fontSize:52}]}>{match.scores[t]}</Text><View style={s.row}><Btn label="+ PONTO" color="#087F78" onPress={()=>score(t,1,'manual','',selected[t])} disabled={!!match.winner}/><Btn label="−" color={C.red} onPress={()=>score(t,-1)} disabled={!match.scores[t]}/></View><Btn label="PONTO NA LINHA" onPress={()=>score(t,1,'manual','bola na linha',selected[t])} disabled={!!match.winner}/><Text style={s.help}>Autor do próximo ponto (opcional)</Text><View style={[s.row,{flexWrap:'wrap'}]}>{[null,...Array.from({length:6},(_,i)=>i+(t==='blue'?1:7))].map(n=><TouchableOpacity key={String(n)} onPress={()=>setSelected(old=>({...old,[t]:n}))} style={{padding:7,borderRadius:6,backgroundColor:selected[t]===n?colorFor(colors[t]):C.panel}}><Text style={s.btnText}>{n===null?'?':n}</Text></TouchableOpacity>)}</View></View>)}</View></View></View>
 {!!match.winner&&<Panel title="SET ENCERRADO"><Text style={s.big}>{teams[match.winner]} venceu!</Text><Text style={s.help}>Retire um ponto para corrigir e reabrir o set.</Text><Btn label="PRÓXIMO SET" color="#B66610" onPress={()=>act({type:'next'})}/></Panel>}
 <Panel title="COMANDO DE VOZ"><Text style={s.help}>{listening?'Microfone ouvindo: Resenha…':voiceEnabled?'Reconectando microfone…':'Ative o microfone para falar comandos com Resenha.'}</Text><Btn label={voiceEnabled?'DESATIVAR MICROFONE':'ATIVAR MICROFONE'} color={voiceEnabled?C.red:'#087F78'} onPress={voiceEnabled?stopVoice:startVoice}/><TextInput value={command} onChangeText={setCommand} placeholder="Resenha, ponto time azul" placeholderTextColor={C.muted} style={s.input}/><Btn label="APLICAR TEXTO" onPress={()=>submitCommand(command)}/>{!!notice&&<Text style={s.help}>{notice}</Text>}</Panel>
 <Panel title="TOP 3 DO SET">{ranking.length?ranking.map((r,i)=><Text key={r.player} style={s.help}>{i+1}º • {athlete(r.player)} • camisa {r.player} • {r.points} ponto(s)</Text>):<Text style={s.help}>Nenhum ponto atribuído a atleta. Selecione a camisa antes de registrar um ponto.</Text>}</Panel>
 <Panel title="HISTÓRICO">{match.history.length?match.history.map(h=><Text key={h.set} style={s.help}>Set {h.set}   {h.scores.blue} × {h.scores.orange}   •   {fmt(h.elapsed)}</Text>):<Text style={s.help}>Nenhum set concluído e arquivado.</Text>}</Panel>
 </>}
 {tab==='jogadores'&&<><Panel title="CADASTRO LOCAL • 12 ATLETAS"><Text style={s.help}>Números 1–6 equipe 1; 7–12 equipe 2. Os nomes ficam neste dispositivo.</Text>{names.map((name,i)=><View key={i} style={s.row}><Text style={[s.number,{color:colorFor(colors[i<6?'blue':'orange'])}]}>#{String(i+1).padStart(2,'0')}</Text><TextInput style={[s.input,{flex:1}]} placeholder={'Nome do atleta '+(i+1)} placeholderTextColor={C.muted} value={name} maxLength={70} onChangeText={v=>setNames(old=>old.map((n,j)=>j===i?v:n))}/></View>)}</Panel></>}
 {tab==='camera'&&<Panel title="CALIBRAÇÃO DA QUADRA"><Text style={s.help}>Câmera real. Coloque no tripé e enquadre as linhas e as extremidades da rede. Reconhecimento automático ainda não conectado.</Text>
 {!permission?.granted?<Btn label="PERMITIR CÂMERA" onPress={requestPermission}/>:<View style={s.camera} onLayout={e=>setSize(e.nativeEvent.layout)}><CameraView style={StyleSheet.absoluteFill} facing="back" onCameraReady={()=>setCameraReady(true)} onMountError={()=>setNotice('Falha ao abrir câmera.')}/><View style={StyleSheet.absoluteFill} onStartShouldSetResponder={()=>true} onResponderRelease={mark}/>{points.map((p,i)=><View pointerEvents="none" key={i} style={[s.marker,{left:p.x*size.width-10,top:p.y*size.height-10}]}><Text style={s.markerText}>{i+1}</Text></View>)}</View>}
 <Text style={s.help}>{points.length<6?'Marque: '+anchors[points.length]:'Seis pontos marcados nesta sessão. Ainda não é calibração automática.'}</Text>
 <View style={s.row}><Btn label="DESFAZER" disabled={!points.length} onPress={()=>setPoints(p=>p.slice(0,-1))}/><Btn label="RECALIBRAR" onPress={()=>setPoints([])}/></View>
 <Text style={s.help}>{swapped?teams.blue+' à direita • '+teams.orange+' à esquerda':teams.blue+' à esquerda • '+teams.orange+' à direita'}</Text><Btn label="TROCAR LADOS" onPress={()=>setSwapped(v=>!v)}/>
 <Text style={s.help}>Leitura de camisas, bola, rede e linhas: modelos ainda não instalados. Pontuação automática desativada.</Text></Panel>}
 {tab==='ajustes'&&<><Panel title="META DE PONTOS"><Text style={s.help}>Ajuste antes de registrar pontos.</Text><View style={s.row}><Btn label="−" onPress={()=>act({type:'target',value:match.target-1})}/><Text style={s.big}>{match.target}</Text><Btn label="+" onPress={()=>act({type:'target',value:match.target+1})}/></View></Panel>
 <Panel title="EQUIPES EDITÁVEIS">{['blue','orange'].map(t=><View key={t} style={{gap:6}}><Text style={s.help}>Equipe {t==='blue'?'1':'2'}</Text><TextInput style={s.input} value={teams[t]} maxLength={24} onChangeText={v=>setTeams(old=>({...old,[t]:v}))} onBlur={()=>setTeams(old=>({...old,[t]:old[t].trim()||defaultTeams[t]}))}/><View style={[s.row,{flexWrap:'wrap'}]}>{palette.map(([n,c])=><TouchableOpacity accessibilityLabel={n} key={n} onPress={()=>setColors(old=>({...old,[t]:n}))} style={{width:32,height:32,borderRadius:16,backgroundColor:c,borderWidth:colors[t]===n?3:0,borderColor:'#FFFFFF'}}/>)}</View><Text style={s.help}>Cor: {colors[t]}</Text></View>)}</Panel><Panel title="LOCUTOR INTELIGENTE"><View style={s.row}><Text style={[s.help,{flex:1}]}>Anunciar bola na linha, fim de set e destaques</Text><Switch value={voice} onValueChange={setVoice}/></View></Panel>
 <Panel title="VISUAL"><Btn label="ESCOLHER FOTO DA GALERIA" onPress={pick}/><Btn label="RESTAURAR FUNDO RESENHA" onPress={()=>setBg(null)}/></Panel>
 <Panel title="PARTIDA"><Btn label="REINICIAR PARTIDA" color={C.red} onPress={()=>Alert.alert('Reiniciar?','O placar e histórico desta sessão serão apagados.',[{text:'Cancelar',style:'cancel'},{text:'Reiniciar',style:'destructive',onPress:()=>act({type:'reset'})}])}/></Panel></>}
 <Text style={s.footer}>Criado por Michele Taiane  •  Versão 0.4</Text>
 </ScrollView></SafeAreaView></ImageBackground>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:C.bg},safe:{flex:1,backgroundColor:'rgba(3,13,22,0.64)',paddingTop:StatusBar.currentHeight||0},brand:{padding:16,alignItems:'center'},eyebrow:{color:C.muted,fontSize:10,letterSpacing:2,fontWeight:'700'},title:{color:C.white,fontSize:33,fontWeight:'900',fontStyle:'italic',marginTop:5},slogan:{color:C.orange,fontSize:11,fontWeight:'800',letterSpacing:1.4,marginTop:4},nav:{flexDirection:'row',backgroundColor:'rgba(6,19,30,0.96)'},navItem:{flex:1,alignItems:'center',paddingVertical:12,borderBottomWidth:3,borderBottomColor:'transparent'},navText:{color:C.muted,fontWeight:'800',fontSize:11},content:{padding:16,paddingBottom:40,gap:12},panel:{backgroundColor:'rgba(9,29,42,0.88)',borderColor:'#24515D',borderWidth:1,borderRadius:15,padding:14,gap:10},label:{color:C.turq,fontWeight:'900',fontSize:12,letterSpacing:1,textAlign:'center'},timer:{color:C.white,fontSize:48,fontWeight:'900',fontVariant:['tabular-nums'],textAlign:'center'},row:{flexDirection:'row',gap:8,alignItems:'center'},btn:{flexGrow:1,padding:12,borderRadius:8,alignItems:'center'},btnText:{color:C.white,fontWeight:'800',fontSize:12,textAlign:'center'},team:{flex:1,borderWidth:1.5,borderRadius:15,padding:12,backgroundColor:'rgba(9,29,42,0.93)',gap:8},score:{color:C.white,fontSize:68,fontWeight:'900',textAlign:'center'},big:{color:C.white,fontSize:24,fontWeight:'900',textAlign:'center'},help:{color:C.muted,fontSize:13,lineHeight:19},input:{color:C.white,backgroundColor:'#193743',borderRadius:8,padding:10,minHeight:44},number:{fontSize:19,fontWeight:'900',width:42},camera:{height:260,borderRadius:10,overflow:'hidden',backgroundColor:C.bg},marker:{position:'absolute',width:20,height:20,borderRadius:10,backgroundColor:C.orange,alignItems:'center',justifyContent:'center'},markerText:{color:C.bg,fontWeight:'900',fontSize:11},footer:{color:C.muted,fontSize:10,textAlign:'center',marginTop:12}});
