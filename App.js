import React, {useState,useEffect,useRef,useReducer} from 'react';
import {View,Text,TextInput,TouchableOpacity,StyleSheet,ScrollView,ImageBackground,StatusBar,Alert,Switch,SafeAreaView} from 'react-native';
import {CameraView,useCameraPermissions} from 'expo-camera';
import * as Speech from 'expo-speech';
import * as ImagePicker from 'expo-image-picker';
import Storage from 'expo-sqlite/kv-store';
const {initialMatch,elapsedAt,move,parseCommand}=require('./src/engine');
const defaultBackground=require('./assets/resenha-background.jpg');
const teams={blue:'Azul',orange:'Laranja'};
const C={bg:'#06131E',panel:'#102634',turq:'#19D6D0',orange:'#FF9B2F',white:'#F2F8FA',muted:'#A8C5D0',red:'#B92340'};
const anchors=['Canto próximo esquerdo','Canto próximo direito','Canto distante direito','Canto distante esquerdo','Extremo esquerdo da faixa da rede','Extremo direito da faixa da rede'];
const fmt=ms=>{const s=Math.floor(ms/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function Btn({label,onPress,color=C.panel,disabled=false}){return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.btn,{backgroundColor:color,opacity:disabled?0.4:1}]}><Text style={s.btnText}>{label}</Text></TouchableOpacity>}
function Panel({title,children}){return <View style={s.panel}><Text style={s.label}>{title}</Text>{children}</View>}
export default function App(){
 const [match,dispatch]=useReducer(move,undefined,()=>initialMatch());
 const [tab,setTab]=useState('placar');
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
 useEffect(()=>{let alive=true;(async()=>{try{const raw=await Storage.getItem('resenha.settings.v1');if(raw&&alive){const x=JSON.parse(raw);if(Array.isArray(x.names)&&x.names.length===12)setNames(x.names);if(typeof x.voice==='boolean')setVoice(x.voice);if(x.bg)setBg(x.bg);}}catch(e){if(alive)setNotice('Não foi possível recuperar as configurações.');}finally{if(alive)setReady(true);}})();return()=>{alive=false};},[]);
 useEffect(()=>{if(ready)Storage.setItem('resenha.settings.v1',JSON.stringify({names,voice,bg})).catch(()=>setNotice('Falha ao salvar as configurações.'));},[ready,names,voice,bg]);
 useEffect(()=>{if(match.started===null)return;setNow(Date.now());const t=setInterval(()=>setNow(Date.now()),250);return()=>clearInterval(t);},[match.started]);
 useEffect(()=>{if(!match.winner){announced.current=null;Speech.stop();return;}const key=match.set+':'+match.winner;if(announced.current===key)return;announced.current=key;if(voice){Speech.speak('Fim de set! Equipe '+teams[match.winner]+' venceu por '+match.scores[match.winner]+' a '+match.scores[match.winner==='blue'?'orange':'blue']+'. Tempo de jogo: '+fmt(match.elapsed)+'.',{language:'pt-BR'});}},[match.winner,match.set,voice]);
 useEffect(()=>{return()=>{Speech.stop()}},[]);
 const act=a=>{const t=Date.now();setNow(t);dispatch({...a,now:t})};
 const score=(team,delta,source='manual')=>act({type:'score',team,delta,source});
 const submitCommand=()=>{const parsed=parseCommand(command);if(!parsed){setNotice('Use: Resenha, ponto azul ou Resenha, tira ponto laranja.');return;}if((parsed.delta===1&&match.winner)||(parsed.delta===-1&&match.scores[parsed.team]===0)){setNotice('Comando não aplicado: confira o placar.');return;}score(parsed.team,parsed.delta,'comando');setNotice('Comando aplicado.');setCommand('');};
 const pick=async()=>{try{const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],quality:0.55,base64:true});if(!result.canceled&&result.assets[0]?.base64)setBg('data:image/jpeg;base64,'+result.assets[0].base64)}catch(e){Alert.alert('Fundo','Não foi possível selecionar a imagem.')}};
 const mark=e=>{if(!cameraReady||points.length>=6||!size.width||!size.height)return;const {locationX,locationY}=e.nativeEvent;setPoints(old=>[...old,{x:Math.max(0,Math.min(1,locationX/size.width)),y:Math.max(0,Math.min(1,locationY/size.height))}]);};
 const changeTab=t=>{if(t==='camera'&&tab!=='camera')setCameraReady(false);setTab(t)};
 return <ImageBackground source={bg?{uri:bg}:defaultBackground} resizeMode="cover" style={s.root}>
 <StatusBar barStyle="light-content"/><SafeAreaView style={s.safe}>
 <View style={s.brand}><Text style={s.eyebrow}>VÔLEI DE AREIA  •  6 X 6</Text><Text style={s.title}>RESENHA <Text style={{color:C.turq}}>VÔLEI</Text></Text><Text style={s.slogan}>SAQUE, BLOQUEIO E RESENHA!</Text></View>
 <View style={s.nav}>{[['placar','PLACAR'],['jogadores','ATLETAS'],['camera','CÂMERA'],['ajustes','AJUSTES']].map(([key,label])=><TouchableOpacity key={key} onPress={()=>changeTab(key)} style={[s.navItem,tab===key&&{borderBottomColor:C.turq}]}><Text style={[s.navText,tab===key&&{color:C.turq}]}>{label}</Text></TouchableOpacity>)}</View>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
 {tab==='placar'&&<>
 <Panel title={'SET '+match.set+'   •   META '+match.target}>
 <Text style={s.timer}>{fmt(elapsedAt(match,now))}</Text><View style={s.row}><Btn label={match.started===null?'▶ INICIAR':'Ⅱ PAUSAR'} onPress={()=>act({type:'timer'})} color="#087F78" disabled={!!match.winner}/></View>
 </Panel>
 <View style={s.row}>{['blue','orange'].map(t=><View key={t} style={[s.team,{borderColor:t==='blue'?C.turq:C.orange}]}><Text style={[s.label,{color:t==='blue'?C.turq:C.orange}]}>{teams[t].toUpperCase()}</Text><Text style={s.score}>{match.scores[t]}</Text><Btn label="+ PONTO" color="#087F78" onPress={()=>score(t,1)} disabled={!!match.winner}/><Btn label="− RETIRAR" color={C.red} onPress={()=>score(t,-1)} disabled={!match.scores[t]}/></View>)}</View>
 {!!match.winner&&<Panel title="SET ENCERRADO"><Text style={s.big}>{teams[match.winner]} venceu!</Text><Text style={s.help}>Retire um ponto para corrigir e reabrir o set.</Text><Btn label="PRÓXIMO SET" color="#B66610" onPress={()=>act({type:'next'})}/></Panel>}
 <Panel title="CORREÇÃO POR COMANDO"><Text style={s.help}>Use o microfone do teclado para ditar e toque em aplicar. Escuta contínua ainda não disponível.</Text><TextInput value={command} onChangeText={setCommand} placeholder="Resenha, ponto azul" placeholderTextColor={C.muted} style={s.input}/><Btn label="APLICAR COMANDO" onPress={submitCommand}/>{!!notice&&<Text style={s.help}>{notice}</Text>}</Panel>
 <Panel title="HISTÓRICO">{match.history.length?match.history.map(h=><Text key={h.set} style={s.help}>Set {h.set}   {h.scores.blue} × {h.scores.orange}   •   {fmt(h.elapsed)}</Text>):<Text style={s.help}>Nenhum set concluído e arquivado.</Text>}</Panel>
 </>}
 {tab==='jogadores'&&<><Panel title="CADASTRO LOCAL • 12 ATLETAS"><Text style={s.help}>Números 1–6 Azul; 7–12 Laranja. Os nomes ficam neste dispositivo.</Text>{names.map((name,i)=><View key={i} style={s.row}><Text style={[s.number,{color:i<6?C.turq:C.orange}]}>#{String(i+1).padStart(2,'0')}</Text><TextInput style={[s.input,{flex:1}]} placeholder={'Nome do atleta '+(i+1)} placeholderTextColor={C.muted} value={name} maxLength={70} onChangeText={v=>setNames(old=>old.map((n,j)=>j===i?v:n))}/></View>)}</Panel></>}
 {tab==='camera'&&<Panel title="CALIBRAÇÃO DA QUADRA"><Text style={s.help}>Câmera real. Coloque no tripé e enquadre as linhas e as extremidades da rede. Reconhecimento automático ainda não conectado.</Text>
 {!permission?.granted?<Btn label="PERMITIR CÂMERA" onPress={requestPermission}/>:<View style={s.camera} onLayout={e=>setSize(e.nativeEvent.layout)}><CameraView style={StyleSheet.absoluteFill} facing="back" onCameraReady={()=>setCameraReady(true)} onMountError={()=>setNotice('Falha ao abrir câmera.')}/><View style={StyleSheet.absoluteFill} onStartShouldSetResponder={()=>true} onResponderRelease={mark}/>{points.map((p,i)=><View pointerEvents="none" key={i} style={[s.marker,{left:p.x*size.width-10,top:p.y*size.height-10}]}><Text style={s.markerText}>{i+1}</Text></View>)}</View>}
 <Text style={s.help}>{points.length<6?'Marque: '+anchors[points.length]:'Seis pontos marcados nesta sessão. Ainda não é calibração automática.'}</Text>
 <View style={s.row}><Btn label="DESFAZER" disabled={!points.length} onPress={()=>setPoints(p=>p.slice(0,-1))}/><Btn label="RECALIBRAR" onPress={()=>setPoints([])}/></View>
 <Text style={s.help}>{swapped?'Azul à direita • Laranja à esquerda':'Azul à esquerda • Laranja à direita'}</Text><Btn label="TROCAR LADOS" onPress={()=>setSwapped(v=>!v)}/>
 <Text style={s.help}>Leitura de camisas, bola, rede e linhas: modelos ainda não instalados. Pontuação automática desativada.</Text></Panel>}
 {tab==='ajustes'&&<><Panel title="META DE PONTOS"><Text style={s.help}>Ajuste antes de registrar pontos.</Text><View style={s.row}><Btn label="−" onPress={()=>act({type:'target',value:match.target-1})}/><Text style={s.big}>{match.target}</Text><Btn label="+" onPress={()=>act({type:'target',value:match.target+1})}/></View></Panel>
 <Panel title="LOCUTOR INTELIGENTE"><View style={s.row}><Text style={[s.help,{flex:1}]}>Anunciar somente fim de set</Text><Switch value={voice} onValueChange={setVoice}/></View></Panel>
 <Panel title="VISUAL"><Btn label="ESCOLHER FOTO DA GALERIA" onPress={pick}/><Btn label="RESTAURAR FUNDO RESENHA" onPress={()=>setBg(null)}/></Panel>
 <Panel title="PARTIDA"><Btn label="REINICIAR PARTIDA" color={C.red} onPress={()=>Alert.alert('Reiniciar?','O placar e histórico desta sessão serão apagados.',[{text:'Cancelar',style:'cancel'},{text:'Reiniciar',style:'destructive',onPress:()=>act({type:'reset'})}])}/></Panel></>}
 <Text style={s.footer}>RESENHA VÔLEI  •  PROTÓTIPO 0.3  •  MODO MANUAL</Text>
 </ScrollView></SafeAreaView></ImageBackground>;
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:C.bg},safe:{flex:1,backgroundColor:'rgba(3,13,22,0.64)',paddingTop:StatusBar.currentHeight||0},brand:{padding:16,alignItems:'center'},eyebrow:{color:C.muted,fontSize:10,letterSpacing:2,fontWeight:'700'},title:{color:C.white,fontSize:33,fontWeight:'900',fontStyle:'italic',marginTop:5},slogan:{color:C.orange,fontSize:11,fontWeight:'800',letterSpacing:1.4,marginTop:4},nav:{flexDirection:'row',backgroundColor:'rgba(6,19,30,0.96)'},navItem:{flex:1,alignItems:'center',paddingVertical:12,borderBottomWidth:3,borderBottomColor:'transparent'},navText:{color:C.muted,fontWeight:'800',fontSize:11},content:{padding:16,paddingBottom:40,gap:12},panel:{backgroundColor:'rgba(9,29,42,0.88)',borderColor:'#24515D',borderWidth:1,borderRadius:15,padding:14,gap:10},label:{color:C.turq,fontWeight:'900',fontSize:12,letterSpacing:1,textAlign:'center'},timer:{color:C.white,fontSize:48,fontWeight:'900',fontVariant:['tabular-nums'],textAlign:'center'},row:{flexDirection:'row',gap:8,alignItems:'center'},btn:{flexGrow:1,padding:12,borderRadius:8,alignItems:'center'},btnText:{color:C.white,fontWeight:'800',fontSize:12,textAlign:'center'},team:{flex:1,borderWidth:1.5,borderRadius:15,padding:12,backgroundColor:'rgba(9,29,42,0.93)',gap:8},score:{color:C.white,fontSize:68,fontWeight:'900',textAlign:'center'},big:{color:C.white,fontSize:24,fontWeight:'900',textAlign:'center'},help:{color:C.muted,fontSize:13,lineHeight:19},input:{color:C.white,backgroundColor:'#193743',borderRadius:8,padding:10,minHeight:44},number:{fontSize:19,fontWeight:'900',width:42},camera:{height:260,borderRadius:10,overflow:'hidden',backgroundColor:C.bg},marker:{position:'absolute',width:20,height:20,borderRadius:10,backgroundColor:C.orange,alignItems:'center',justifyContent:'center'},markerText:{color:C.bg,fontWeight:'900',fontSize:11},footer:{color:C.muted,fontSize:10,textAlign:'center',marginTop:12}});
