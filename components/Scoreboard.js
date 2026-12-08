import React,{useState} from 'react';
import {View,Text,TouchableOpacity,Pressable,StyleSheet,Modal,ScrollView,useWindowDimensions} from 'react-native';
const C={bg:'#06131E',white:'#F7FAFC',muted:'#A8C5D0',turq:'#19D6D0'};
function Small({label,onPress,disabled=false,color=C.white,style,accessibilityLabel}){return <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel||label} disabled={disabled} onPress={onPress} style={[s.small,style,disabled&&{opacity:.32}]}><Text numberOfLines={1} adjustsFontSizeToFit style={[s.smallText,{color}]}>{label}</Text></TouchableOpacity>}
function Stat({label,value}){return <View style={s.stat}><Text style={s.statLabel}>{label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.statValue}>{value}</Text></View>}
export default function Scoreboard({match,teams,colors,elapsed,total,score,onTimer,onNext,names,voiceEnabled,listening,onVoice}){
 const {width,height}=useWindowDimensions(),wide=width>height;
 const [area,setArea]=useState({width:0,height:0});
 const [author,setAuthor]=useState({blue:null,orange:null});
 const [authorTeam,setAuthorTeam]=useState(null);
 const resetAuthor=t=>setAuthor(old=>({...old,[t]:null}));
 const add=(t,line=false)=>{if(match.winner)return;score(t,1,'manual',line?'bola na linha':'',author[t]);resetAuthor(t);};
 const next=()=>{setAuthor({blue:null,orange:null});onNext();};
 const cardH=area.height?(wide?area.height:Math.max(0,(area.height-8)/2)):wide?height*.65:height*.32;
 const cardW=area.width?(wide?(area.width-10)/2:area.width):width*.45;
 const font=Math.max(42,Math.min(230,cardH*(wide ? .63 : .55),cardW*.61));
 const compact=height<420&&wide;
 return <View style={[s.root,wide&&{paddingHorizontal:12}]}>
 <View style={[s.stats,compact&&{paddingVertical:2}]}>
 <Stat label="SET" value={match.set}/><Stat label="META" value={match.target}/><Stat label="TEMPO DO SET" value={elapsed}/><Stat label="TOTAL" value={total}/>
 <Small label={match.started===null?'▶':'Ⅱ'} accessibilityLabel={match.started===null?'Iniciar cronômetro':'Pausar cronômetro'} disabled={!!match.winner} onPress={onTimer} color={C.turq} style={s.iconButton}/>
 </View>
 <View style={[s.cards,wide&&s.horizontal]} onLayout={e=>setArea(e.nativeEvent.layout)}>
 {['blue','orange'].map(t=><View key={t} style={[s.team,{borderTopColor:'#EAE2F4',borderLeftColor:colors[t],borderRightColor:'#88819B',borderBottomColor:'#565069',backgroundColor:colors[t]+'1F'}]}>
 <Text numberOfLines={1} adjustsFontSizeToFit style={[s.teamName,{color:colors[t],fontSize:compact?19:29}]}>{teams[t].toUpperCase()}</Text>
 <Pressable accessibilityRole="button" accessibilityLabel={teams[t]+', '+match.scores[t]+' pontos. Toque para adicionar um ponto'} disabled={!!match.winner} onPress={()=>add(t)} style={({pressed})=>[s.touch,pressed&&{backgroundColor:colors[t]+'28'}]}>
 <Text numberOfLines={1} adjustsFontSizeToFit style={[s.number,{fontSize:font,lineHeight:font*1.05}]}>{match.scores[t]}</Text>
 <Text numberOfLines={1} style={[s.hint,compact&&{fontSize:10}]}>{match.winner?(match.winner===t?'VENCEDOR DO SET':'SET ENCERRADO'):'Toque no placar para marcar'}</Text>
 </Pressable>
 <View style={s.controls}>
 <Small label="−1" accessibilityLabel={'Retirar ponto de '+teams[t]} disabled={match.finished||!match.scores[t]} onPress={()=>{score(t,-1);resetAuthor(t)}}/>
 <Small label="Linha" accessibilityLabel={'Registrar ponto na linha para '+teams[t]} disabled={!!match.winner} onPress={()=>add(t,true)}/>
 <Small label={author[t]===null?'Autor':'#'+author[t]} accessibilityLabel={'Escolher autor do próximo ponto de '+teams[t]} disabled={!!match.winner} onPress={()=>setAuthorTeam(t)} color={author[t]===null?C.white:colors[t]}/>
 </View></View>)}
 </View>
 <View style={s.footer}>
 <Small label={voiceEnabled?(listening?'● Ouvindo':'● Voz ativa'):'🎙 Voz'} accessibilityLabel={voiceEnabled?'Desativar reconhecimento de voz':'Ativar reconhecimento de voz'} onPress={onVoice} color={voiceEnabled?C.turq:C.white} style={s.footerButton}/>
 {match.finished?<Text style={s.result}>Sets: {match.history.filter(set=>set.winner==='blue').length+Number(match.winner==='blue')} × {match.history.filter(set=>set.winner==='orange').length+Number(match.winner==='orange')}</Text>:match.winner&&<Small label="Próximo set ▶" onPress={next} color={C.turq} style={s.footerButton}/>}
 </View>
 <Modal visible={authorTeam!==null} transparent animationType="fade" onRequestClose={()=>setAuthorTeam(null)}>
 <View style={s.shade}><View style={[s.dialog,{maxHeight:height*.84}]}>
 <Text style={s.dialogTitle}>Autor do próximo ponto</Text><Text style={s.dialogHint}>Opcional. Selecione a camisa e depois toque no placar. A seleção vale só para um ponto.</Text>
 <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.athletes}>
 {authorTeam!==null&&Array.from({length:6},(_,i)=>i+(authorTeam==='blue'?1:7)).map(n=><TouchableOpacity key={n} accessibilityRole="button" onPress={()=>{setAuthor(old=>({...old,[authorTeam]:n}));setAuthorTeam(null)}} style={[s.athlete,{borderColor:colors[authorTeam]}]}><Text style={[s.shirt,{color:colors[authorTeam]}]}>#{n}</Text><Text numberOfLines={1} style={s.athleteName}>{names[n-1]?.trim()||'Camisa '+n}</Text></TouchableOpacity>)}
 </ScrollView>
 <View style={s.controls}><Small label="Sem autor" onPress={()=>{if(authorTeam)resetAuthor(authorTeam);setAuthorTeam(null)}}/><Small label="Fechar" onPress={()=>setAuthorTeam(null)}/></View>
 </View></View></Modal>
 </View>
}
const s=StyleSheet.create({
root:{flex:1,paddingHorizontal:10,paddingTop:5,paddingBottom:5,gap:6},
result:{color:C.white,fontSize:17,fontWeight:'900'},stats:{flexDirection:'row',alignItems:'center',borderRadius:18,backgroundColor:'rgba(6,19,30,.94)',borderWidth:2,borderColor:'#80748F',paddingVertical:4,paddingHorizontal:6,gap:3},
stat:{flex:1,alignItems:'center',borderRightWidth:1,borderRightColor:'#294653',paddingHorizontal:2},statLabel:{color:C.muted,fontSize:10,fontWeight:'800'},statValue:{color:C.turq,fontSize:20,fontWeight:'900',fontVariant:['tabular-nums']},
iconButton:{flex:0,minWidth:44,paddingHorizontal:8},cards:{flex:1,gap:8,minHeight:0},horizontal:{flexDirection:'row',gap:10},team:{flex:1,minWidth:0,minHeight:0,borderWidth:4,borderRadius:18,padding:6,backgroundColor:'#102634',overflow:'hidden'},
teamName:{fontWeight:'900',fontStyle:'italic',textAlign:'center',paddingTop:1,paddingHorizontal:5},
touch:{flex:1,minHeight:0,justifyContent:'center',alignItems:'center',borderRadius:12},number:{color:C.white,fontWeight:'900',fontVariant:['tabular-nums'],includeFontPadding:false,textAlign:'center',fontStyle:'italic'},hint:{color:C.muted,fontSize:12,textAlign:'center',paddingBottom:2},
controls:{flexDirection:'row',gap:6},small:{flex:1,minHeight:34,borderRadius:20,borderWidth:2,borderColor:'#877D96',backgroundColor:'rgba(6,19,30,.72)',paddingHorizontal:6,justifyContent:'center',alignItems:'center'},smallText:{fontWeight:'900',fontSize:15,textAlign:'center'},
footer:{flexDirection:'row',alignItems:'center',gap:6,minHeight:34},footerButton:{flex:0,minWidth:76,paddingHorizontal:10},brand:{flex:1,color:'#FF9B2F',textAlign:'center',fontSize:10,fontWeight:'800'},
shade:{flex:1,backgroundColor:'rgba(0,0,0,.72)',justifyContent:'center',alignItems:'center',padding:18},dialog:{width:'100%',maxWidth:450,padding:14,borderRadius:18,borderWidth:1,borderColor:'#345560',backgroundColor:'#102634',gap:8},dialogTitle:{color:C.white,fontSize:19,fontWeight:'900'},dialogHint:{color:C.muted,fontSize:12},athletes:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingVertical:4},athlete:{width:'31%',borderWidth:1,borderRadius:9,padding:6,alignItems:'center'},shirt:{fontSize:19,fontWeight:'900'},athleteName:{color:C.white,fontSize:11,maxWidth:'100%'}
});
