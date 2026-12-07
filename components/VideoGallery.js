import React,{useEffect,useState} from 'react';
import {View,Text,TouchableOpacity,ScrollView,StyleSheet,Modal,Alert,AppState,ActivityIndicator} from 'react-native';
import {useVideoPlayer,VideoView} from 'expo-video';
import {listVideos,deleteVideo,shareVideo,saveExternal,makeClip} from '../src/videoStore';
const C={bg:'#06131E',panel:'#102634',white:'#F2F8FA',muted:'#A8C5D0',turq:'#19D6D0',orange:'#FF9B2F'};
function Button({label,onPress,disabled}){return <TouchableOpacity accessibilityRole="button" disabled={disabled} onPress={onPress} style={[s.btn,disabled&&{opacity:.4}]}><Text style={s.btnText}>{label}</Text></TouchableOpacity>}
function fmt(t){const sec=Math.floor(t||0);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function Player({uri,onClose}){const player=useVideoPlayer(uri,p=>{p.play()});return <Modal visible animationType="fade" onRequestClose={onClose}><View style={{flex:1,backgroundColor:C.bg,padding:10}}><VideoView player={player} nativeControls style={{flex:1}}/><Button label="FECHAR VÍDEO" onPress={onClose}/></View></Modal>}
export default function VideoGallery({refresh}){
 const [items,setItems]=useState([]),[busy,setBusy]=useState(false),[uri,setUri]=useState(null),[error,setError]=useState('');
 const reload=async()=>{try{setItems(await listVideos());setError('')}catch(e){setError('Não foi possível abrir a galeria.')}};
 useEffect(()=>{reload();const sub=AppState.addEventListener('change',v=>{if(v==='active')reload()});return()=>sub.remove()},[refresh]);
 const run=async fn=>{if(busy)return;setBusy(true);try{await fn()}catch(e){Alert.alert('Vídeos',e.message||'Não foi possível concluir.')}finally{setBusy(false)}};
 const save=(u,title)=>run(async()=>{await saveExternal(u,title);Alert.alert('Salvo','Uma cópia permanente foi salva na galeria do celular. A cópia temporária continua com a validade original.');});
 const share=u=>run(()=>shareVideo(u));
 const exportMark=(item,mark,action)=>run(async()=>{const u=await makeClip(item,mark);if(action==='save'){await saveExternal(u,'Resenha-destaque-'+item.createdAt+'-'+Math.round(mark.seconds));Alert.alert('Destaque salvo','A cópia está na galeria do celular.');}else if(action==='play')setUri(u);else await shareVideo(u)});
 return <ScrollView contentContainerStyle={s.root}><Text style={s.title}>GALERIA TEMPORÁRIA</Text><Text style={s.help}>Vídeos ficam neste celular por 7 dias. Salve ou compartilhe o que quiser guardar. A limpeza ocorre ao abrir ou voltar ao aplicativo, não em segundo plano. Arquivos já exportados não são apagados.</Text>
 {busy&&<ActivityIndicator color={C.turq}/>}
 {!!error&&<Text style={s.help}>{error}</Text>}
 {!items.length&&<Text style={s.help}>Nenhuma partida gravada. Abra Câmera e toque em GRAVAR.</Text>}
 {items.map(item=><View key={item.id} style={s.card}><Text style={s.heading}>{item.teams.blue} × {item.teams.orange}</Text><Text style={s.help}>{new Date(item.createdAt).toLocaleString('pt-BR')} • {fmt(item.duration)} • {(item.size/1048576).toFixed(1)} MB</Text><Text style={{color:C.orange,fontSize:12}}>Expira: {new Date(item.expiresAt).toLocaleString('pt-BR')}</Text><View style={s.row}><Button label="ASSISTIR" disabled={busy} onPress={()=>setUri(item.uri)}/><Button label="SALVAR" disabled={busy} onPress={()=>save(item.uri,'Resenha-partida-'+item.createdAt)}/><Button label="COMPARTILHAR" disabled={busy} onPress={()=>share(item.uri)}/></View>
 <Text style={s.heading}>Destaques ({item.marks.length})</Text>{!item.marks.length&&<Text style={s.help}>Nenhum destaque marcado.</Text>}
 {item.marks.map((m,i)=><View key={i} style={{gap:4}}><Text style={s.help}>{fmt(m.seconds)} • {m.label}</Text><View style={s.row}><Button label="VER TRECHO" disabled={busy} onPress={()=>exportMark(item,m,'play')}/><Button label="SALVAR MP4" disabled={busy} onPress={()=>exportMark(item,m,'save')}/><Button label="ENVIAR" disabled={busy} onPress={()=>exportMark(item,m,'share')}/></View></View>)}
 <Button label="APAGAR TEMPORÁRIO" disabled={busy} onPress={()=>Alert.alert('Apagar gravação?','A cópia temporária e seus recortes serão removidos.',[{text:'Cancelar',style:'cancel'},{text:'Apagar',style:'destructive',onPress:()=>run(async()=>{await deleteVideo(item);await reload()})}])}/></View>)}
 {uri&&<Player uri={uri} onClose={()=>setUri(null)}/>}</ScrollView>
}
const s=StyleSheet.create({root:{padding:12,gap:10},title:{color:C.turq,fontWeight:'900',fontSize:20},help:{color:C.muted,fontSize:12,lineHeight:18},card:{backgroundColor:C.panel,borderColor:'#345560',borderWidth:1,borderRadius:12,padding:10,gap:8},heading:{color:C.white,fontSize:14,fontWeight:'800'},row:{flexDirection:'row',flexWrap:'wrap',gap:6},btn:{backgroundColor:'#203D4B',borderRadius:7,padding:10,flexGrow:1,alignItems:'center'},btnText:{color:C.white,fontWeight:'800',fontSize:11}});
