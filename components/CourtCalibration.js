import React,{useState,useRef,useEffect} from 'react';
import {View,Text,TouchableOpacity,StyleSheet,ScrollView,useWindowDimensions,Alert,AppState,Switch,BackHandler} from 'react-native';
import {useKeepAwake} from 'expo-keep-awake';
import {saveRecording} from '../src/videoStore';
import {CameraView,useCameraPermissions,useMicrophonePermissions} from 'expo-camera';
const {initialCourt,validCourt,netEnds,moveCorner,moveNet}=require('../src/court');
const C={ink:'#06131E',white:'#F3FAFF',turq:'#19D6D0',amber:'#FFBF38',muted:'#A8C5D0'};
function Button({label,onPress,disabled=false,active=false}){return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.button,active&&s.active,disabled&&{opacity:.35}]}><Text style={s.buttonText}>{label}</Text></TouchableOpacity>}
function Line({a,b,w,h,color,thickness=2}){const dx=(b.x-a.x)*w,dy=(b.y-a.y)*h,len=Math.hypot(dx,dy);return <View pointerEvents="none" style={{position:'absolute',left:(a.x+b.x)*w/2-len/2,top:(a.y+b.y)*h/2-thickness/2,width:len,height:thickness,backgroundColor:color,transform:[{rotate:Math.atan2(dy,dx)+'rad'}]}}/>}
export default function CourtCalibration({saved,onSave,teams,colors,swapped,onSwap,names,onRoster,onRecording,onRecorded,match,score,onVoice,voiceEnabled,stopVoice,onGallery}){
 const {width,height}=useWindowDimensions(),wide=width>height;
 useKeepAwake();
 const [permission,ask]=useCameraPermissions();
 const [mic,askMic]=useMicrophonePermissions();
 const [audio,setAudio]=useState(false),[recording,setRecording]=useState(false),[saving,setSaving]=useState(false),[recSeconds,setRecSeconds]=useState(0);
 const camera=useRef(null),session=useRef(null),stopping=useRef(false);
 const stop=()=>{if(!session.current||stopping.current)return;stopping.current=true;setSaving(true);try{camera.current?.stopRecording()}catch(e){setError('Falha ao parar a gravação.')}};
 const markHighlight=(label,at=Date.now())=>{const q=session.current;if(!q)return;const seconds=Math.max(0,(at-q.start)/1000);if(q.marks.length<500)q.marks.push({seconds,label});};
 useEffect(()=>{if(!recording)return;const timer=setInterval(()=>{if(session.current)setRecSeconds(Math.floor((Date.now()-session.current.start)/1000))},1000);return()=>clearInterval(timer)},[recording]);
 useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state!=='active')stop()});const back=BackHandler.addEventListener('hardwareBackPress',()=>{if(!session.current)return false;Alert.alert('Gravação em andamento','Finalize antes de sair.');return true});return()=>{sub.remove();back.remove()}},[]);
 useEffect(()=>{const q=session.current;if(!q)return;for(const event of match.log||[]){if(event.at>=q.start&&!q.seen.has(event)){q.seen.add(event);if(event.delta===1)markHighlight('Ponto '+(teams[event.team]||event.team),event.at);}}},[match.log]);
 const start=async()=>{if(!ready||!camera.current||session.current||saving)return;
  if(audio){const p=mic?.granted?mic:await askMic();if(!p.granted){Alert.alert('Microfone','Autorize o microfone ou desligue o áudio do vídeo.');return;}stopVoice();}
  if(session.current)return;
  const q={start:Date.now(),marks:[],seen:new Set(match.log||[]),teams:{...teams},orientation:wide?'horizontal':'vertical'};session.current=q;stopping.current=false;setRecording(true);setRecSeconds(0);onRecording(true);setEditing(false);
  try{const result=await camera.current.recordAsync({maxDuration:3600,maxFileSize:1900000000});setSaving(true);if(!result?.uri)throw Error('A câmera não retornou um vídeo.');await saveRecording(result.uri,q.start,Date.now(),q.marks,q.teams,q.orientation);onRecorded();Alert.alert('Gravação concluída','Vídeo disponível na galeria temporária por 7 dias.');}
  catch(e){Alert.alert('Gravação',e.message||'Falha ao gravar ou salvar o vídeo.');}
  finally{session.current=null;stopping.current=false;setRecording(false);setSaving(false);onRecording(false);}
 };
 useEffect(()=>{if(session.current&&session.current.orientation!==(wide?'horizontal':'vertical'))stop()},[wide]);

 const [court,setCourt]=useState(saved?.court||initialCourt());
 const [zoom,setZoom]=useState(saved?.zoom||0);
 const [layout,setLayout]=useState({width:0,height:0});
 const [ready,setReady]=useState(false),[error,setError]=useState('');
 const [editing,setEditing]=useState(false),[confirmed,setConfirmed]=useState(false);
 const [checked,setChecked]=useState([false,false,false]);
 const [showGuide,setShowGuide]=useState(true);
 const drag=useRef(null),prevLayout=useRef(null);
 const count=names.filter(x=>x.trim()).length;
 const invalidate=()=>{setConfirmed(false);setChecked([false,false,false]);onSave(null)};
 const changeZoom=v=>{const next=Math.max(0,Math.min(1,v));if(next!==zoom){setZoom(next);invalidate();}};
 const layoutChanged=e=>{const {width:w,height:h}=e.nativeEvent.layout;const p=prevLayout.current;prevLayout.current={width:w,height:h};if(p&&(Math.abs(p.width-w)>2||Math.abs(p.height-h)>2)){setCourt(initialCourt());invalidate();}setLayout({width:w,height:h});};
 useEffect(()=>{if(saved?.viewport&&layout.width&&layout.height&&(Math.abs(saved.viewport.width/layout.width-1)>.08||Math.abs(saved.viewport.height/layout.height-1)>.08)){setCourt(initialCourt());}},[layout.width,layout.height]);
 const ends=netEnds(court);
 const handle=(p,i,net=false)=><View key={(net?'net':'corner')+i} accessibilityLabel={net?'Extremidade da divisão da rede '+(i+1):'Canto da quadra '+(i+1)} onStartShouldSetResponder={()=>true} onMoveShouldSetResponder={()=>true} onResponderGrant={e=>{drag.current={x:e.nativeEvent.pageX,y:e.nativeEvent.pageY,p:{...p}}}} onResponderMove={e=>{const d=drag.current;if(!d||!layout.width||!layout.height)return;const v={x:d.p.x+(e.nativeEvent.pageX-d.x)/layout.width,y:d.p.y+(e.nativeEvent.pageY-d.y)/layout.height};setCourt(old=>net?moveNet(old,i,v):moveCorner(old,i,v));}} onResponderRelease={()=>{drag.current=null}} onResponderTerminate={()=>{drag.current=null}} style={[s.handle,{left:p.x*layout.width-22,top:p.y*layout.height-22}]}><View pointerEvents="none" style={[s.dot,{backgroundColor:net?C.amber:C.turq}]}><Text style={s.dotText}>{net?'R':i+1}</Text></View></View>;
 const startEdit=()=>{setShowGuide(true);setEditing(true);invalidate()};
 const reset=()=>{setCourt(initialCourt());setZoom(0);setEditing(false);setShowGuide(true);invalidate()};
 const save=()=>{if(!ready||!layout.width||!layout.height||!validCourt(court)||!checked.every(Boolean))return;setEditing(false);setConfirmed(true);onSave({court,zoom,viewport:layout,confirmedAt:Date.now()});};
 const first=swapped?teams.orange:teams.blue,second=swapped?teams.blue:teams.orange;
 const firstColor=swapped?colors.orange:colors.blue,secondColor=swapped?colors.blue:colors.orange;
 return <View style={[s.root,wide&&{flexDirection:'row'}]}>
 <View style={[s.main,!wide&&{flex:1.35}]}>
 <View style={s.top}><Text style={s.title}>AJUSTAR QUADRA</Text><Text style={[s.status,{color:confirmed?C.turq:C.amber}]}>{confirmed?'Enquadramento confirmado':editing?'Ajustando contorno':'Posicione o celular no tripé'}</Text></View>
 <View style={s.preview} onLayout={layoutChanged}>
 {permission?.granted?<CameraView ref={camera} style={StyleSheet.absoluteFill} facing="back" mode="video" videoQuality="720p" mute={!audio} zoom={zoom} onCameraReady={()=>{setReady(true);setError('')}} onMountError={e=>{setReady(false);setError(e.message||'Não foi possível abrir a câmera.')}}/>:<View style={s.center}><Text style={s.help}>Permita o acesso à câmera para enquadrar a quadra.</Text><Button label="PERMITIR CÂMERA" onPress={ask}/></View>}
 {permission?.granted&&ready&&showGuide&&layout.width>0&&<View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
 {court.corners.map((p,i)=><Line key={i} a={p} b={court.corners[(i+1)%4]} w={layout.width} h={layout.height} color={C.turq}/>)}
 <Line a={ends[0]} b={ends[1]} w={layout.width} h={layout.height} color={C.amber} thickness={3}/>
 {editing&&!recording&&court.corners.map((p,i)=>handle(p,i))}{editing&&!recording&&ends.map((p,i)=>handle(p,i,true))}
 </View>}
 {!!error&&<View style={s.center}><Text style={s.help}>{error}</Text></View>}
 </View>
 <View style={s.zoomRow}><Button label="− ZOOM" disabled={recording||saving||!ready||zoom<=0} onPress={()=>changeZoom(zoom-.025)}/><Text style={s.help}>{zoom===0?'Sem zoom':Math.round(zoom*100)+'% do zoom máximo'}</Text><Button label="+ ZOOM" disabled={recording||saving||!ready||zoom>=1} onPress={()=>changeZoom(zoom+.025)}/><Button label="RESET" disabled={recording||saving||!ready||zoom===0} onPress={()=>changeZoom(0)}/></View>
 <View style={s.row}><Button label={saving?"SALVANDO…":recording?"■ PARAR • "+Math.floor(recSeconds/60)+":"+String(recSeconds%60).padStart(2,"0"):"● GRAVAR"} disabled={!ready||saving} active={recording} onPress={recording?stop:start}/><Button label="★ DESTAQUE" disabled={!recording||saving} onPress={()=>markHighlight("Destaque manual")}/><Button label="GALERIA" disabled={recording||saving} onPress={onGallery}/></View>
 </View>
 <ScrollView style={[s.options,wide&&{width:Math.min(300,width*.38),flexGrow:0}]} contentContainerStyle={s.optionsContent}>
 <Text style={s.heading}>Gravação da partida</Text><View style={s.row}><Text style={s.help}>Gravar áudio (desliga comandos de voz)</Text><Switch value={audio} disabled={recording||saving} onValueChange={setAudio}/></View><Text style={s.help}>720p • até 60 min ou 1,9 GB por gravação. Mantenha a tela aberta. Peça autorização dos participantes. Arquivos expiram em 7 dias.</Text><Button label={voiceEnabled?"DESLIGAR VOZ":"ATIVAR VOZ"} disabled={audio||saving} onPress={onVoice}/>{recording&&<><Text style={s.heading}>Placar durante gravação</Text><View style={s.row}><Button label={teams.blue+" +1 • "+match.scores.blue} disabled={!!match.winner} onPress={()=>score("blue",1)}/><Button label={teams.orange+" +1 • "+match.scores.orange} disabled={!!match.winner} onPress={()=>score("orange",1)}/></View><Text style={s.help}>Pontos registrados viram candidatos a destaque.</Text></>}
 <Text style={[s.heading,{color:wide?C.turq:C.amber}]}>{wide?'Horizontal • recomendado para leitura':'Vertical • confira se nada ficou cortado'}</Text><Text style={s.help}>{saved?'Guia salvo para esta orientação. Confira novamente antes de usar.':'Sem guia salvo nesta orientação.'}</Text><Text style={s.heading}>1. Enquadre a quadra inteira</Text><Text style={s.help}>Use a câmera na horizontal e deixe espaço acima da rede para a bola. Se estiver cortando as linhas mesmo sem zoom, afaste ou eleve o tripé.</Text>
 <Text style={s.heading}>2. Alinhe o desenho</Text><Text style={s.help}>Arraste os quatro cantos turquesa até as quinas reais da quadra. A linha amarela indica a divisão no chão sob a rede; arraste os dois marcadores R para alinhá-la.</Text>
 <View style={s.row}><Button label="AJUSTAR CONTORNO" active={editing} disabled={recording||saving||!ready} onPress={startEdit}/><Button label={showGuide?'OCULTAR GUIA':'MOSTRAR GUIA'} onPress={()=>{setShowGuide(v=>!v);setEditing(false)}}/></View>
 <View style={s.row}><Button label="REDE ↕" active={court.axis==='vertical'} onPress={()=>{setCourt(c=>({...c,axis:'vertical',net:[.5,.5]}));invalidate()}}/><Button label="REDE ↔" active={court.axis==='horizontal'} onPress={()=>{setCourt(c=>({...c,axis:'horizontal',net:[.5,.5]}));invalidate()}}/></View>
 <Text style={s.heading}>Conferência visual (manual)</Text>{["Todas as quatro linhas visíveis","Rede e espaço acima visíveis","Os 12 jogadores cabem no quadro"].map((label,i)=><Button key={label} label={(checked[i]?"✓ ":"○ ")+label} active={checked[i]} disabled={!ready} onPress={()=>{setConfirmed(false);onSave(null);setChecked(old=>old.map((v,j)=>i===j?!v:v))}}/>)}<View style={s.row}><Button label="REFAZER" onPress={reset}/><Button label="CONFIRMAR QUADRA" active disabled={!ready||!validCourt(court)||!checked.every(Boolean)} onPress={save}/></View>
 <Text style={s.heading}>3. Equipes e jogadores</Text>
 <Text style={[s.help,{color:firstColor}]}>{court.axis==='vertical'?'Esquerda':'Parte superior'}: {first}</Text><Text style={[s.help,{color:secondColor}]}>{court.axis==='vertical'?'Direita':'Parte inferior'}: {second}</Text>
 <Button label="TROCAR LADOS" onPress={()=>{onSwap();invalidate()}}/>
 <Text style={s.help}>{count}/12 nomes cadastrados. Camisas 1–6: {teams.blue}. Camisas 7–12: {teams.orange}.</Text><Button label="CADASTRAR ATLETAS" disabled={recording||saving} onPress={onRoster}/>
 <Text style={s.heading}>Reconhecimento por IA</Text><Text style={s.help}>O guia é salvo por orientação no aparelho e precisa ser conferido antes de cada uso. Ainda não identifica os atletas, as faixas da rede nem a bola pela imagem. Não registra pontos automáticos.</Text>
 </ScrollView></View>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:C.ink},main:{flex:1,padding:8,gap:6},top:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',alignItems:'center',gap:6},title:{color:C.white,fontSize:15,fontWeight:'900'},status:{fontSize:11,fontWeight:'700'},preview:{flex:1,minHeight:120,backgroundColor:'#102634',borderRadius:10,overflow:'hidden'},center:{...StyleSheet.absoluteFillObject,justifyContent:'center',alignItems:'center',padding:15,gap:10,backgroundColor:'#102634'},zoomRow:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:5},button:{backgroundColor:'#203D4B',borderRadius:7,paddingHorizontal:10,paddingVertical:10,alignItems:'center',justifyContent:'center',minHeight:36},active:{backgroundColor:'#087F78'},buttonText:{color:C.white,fontWeight:'800',fontSize:11,textAlign:'center'},help:{color:C.muted,fontSize:12,lineHeight:17},heading:{color:C.turq,fontWeight:'800',fontSize:13,marginTop:6},options:{flex:1,borderColor:'#24515D',borderWidth:1,borderRadius:10,margin:6},optionsContent:{padding:10,gap:8},row:{flexDirection:'row',gap:5,flexWrap:'wrap'},handle:{position:'absolute',width:44,height:44,justifyContent:'center',alignItems:'center'},dot:{width:23,height:23,borderWidth:2,borderColor:C.ink,borderRadius:12,alignItems:'center',justifyContent:'center'},dotText:{color:C.ink,fontSize:11,fontWeight:'900'}});
