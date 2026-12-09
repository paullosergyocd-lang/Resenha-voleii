import React,{useState} from 'react';
import {View,Text,TouchableOpacity,Pressable,StyleSheet,Modal,ScrollView,useWindowDimensions} from 'react-native';
import {colors as C, metalBorder} from '../src/theme';
function Small({label,onPress,disabled=false,color=C.white,style,accessibilityLabel}){return <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel||label} disabled={disabled} onPress={onPress} style={[s.small,style,disabled&&{opacity:.32}]}><Text numberOfLines={1} adjustsFontSizeToFit style={[s.smallText,{color}]}>{label}</Text></TouchableOpacity>}
function Stat({label,value}){return <View style={s.stat}><Text numberOfLines={1} adjustsFontSizeToFit style={s.statLabel}>{label}</Text><Text numberOfLines={1} adjustsFontSizeToFit style={s.statValue}>{value}</Text></View>}
export default function Scoreboard({match,teams,colors,elapsed,total,score,onTimer,onNext,names,voiceEnabled,listening,onVoice}){
 const {width,height}=useWindowDimensions(),wide=width>height;
 const [scoreArea,setScoreArea]=useState(null);
 const [author,setAuthor]=useState({blue:null,orange:null});
 const [authorTeam,setAuthorTeam]=useState(null);
 const resetAuthor=t=>setAuthor(old=>({...old,[t]:null}));
 const add=(t,line=false)=>{if(match.winner)return;score(t,1,'manual',line?'bola na linha':'',author[t]);resetAuthor(t);};
 const next=()=>{setAuthor({blue:null,orange:null});onNext();};
 const compact=wide&&height<420;
 const scoreWidth=scoreArea?.width??(wide?width*.45:width*.9);
 const scoreHeight=scoreArea?.height??height*(wide ? .46 : .24);
 const font=Math.max(20,Math.min(260,Math.floor(scoreHeight-(compact?14:18)),Math.floor(scoreWidth*.66)));
 const measureScore=({nativeEvent:{layout:{width,height}}})=>{
  setScoreArea(previous=>previous?.width===width&&previous?.height===height?previous:{width,height});
 };
 return <View style={[s.root,wide&&{paddingHorizontal:12}]}>
 <View style={[s.stats,compact&&s.compactStats]}>
 <Stat label="SET" value={match.set}/><Stat label="META" value={match.target}/><Stat label="TEMPO DO SET" value={elapsed}/><Stat label="TOTAL" value={total}/>
 <Small label={match.started===null?'▶':'Ⅱ'} accessibilityLabel={match.started===null?'Iniciar cronômetro':'Pausar cronômetro'} disabled={!!match.winner} onPress={onTimer} color={C.lime} style={s.iconButton}/>
 </View>
 <View style={[s.cards,wide&&s.horizontal]}>
 {['blue','orange'].map(t=><View key={t} style={[s.team,compact&&s.compactTeam]}>
 <Text numberOfLines={1} adjustsFontSizeToFit style={[s.teamName,compact&&s.compactTeamName,{color:colors[t]}]}>{teams[t].toUpperCase()}</Text>
 <Pressable accessibilityRole="button" accessibilityLabel={teams[t]+', '+match.scores[t]+' pontos. Toque para adicionar um ponto'} disabled={!!match.winner} onPress={()=>add(t)} onLayout={t==='blue'?measureScore:undefined} style={({pressed})=>[s.touch,pressed&&{backgroundColor:colors[t]+'28'}]}>
 <Text numberOfLines={1} adjustsFontSizeToFit style={[s.number,{fontSize:font,lineHeight:font}]}>{match.scores[t]}</Text>
 <Text numberOfLines={1} adjustsFontSizeToFit style={[s.hint,compact&&s.compactHint]}>{match.winner?(match.winner===t?'VENCEDOR DO SET':'SET ENCERRADO'):'Toque no placar para marcar'}</Text>
 </Pressable>
 <View style={s.controls}>
 <Small label="−1" accessibilityLabel={'Retirar ponto de '+teams[t]} disabled={match.finished||!match.scores[t]} onPress={()=>{score(t,-1);resetAuthor(t)}}/>
 <Small label="Linha" accessibilityLabel={'Registrar ponto na linha para '+teams[t]} disabled={!!match.winner} onPress={()=>add(t,true)}/>
 <Small label={author[t]===null?'Autor':'#'+author[t]} accessibilityLabel={'Escolher autor do próximo ponto de '+teams[t]} disabled={!!match.winner} onPress={()=>setAuthorTeam(t)} color={author[t]===null?C.white:colors[t]}/>
 </View></View>)}
 </View>
 <View style={s.footer}>
 <Small label={voiceEnabled?(listening?'● Ouvindo':'● Voz ativa'):'🎙 Voz'} accessibilityLabel={voiceEnabled?'Desativar reconhecimento de voz':'Ativar reconhecimento de voz'} onPress={onVoice} color={voiceEnabled?C.lime:C.white} style={s.footerButton}/>
 {match.finished?<Text style={s.result}>Sets: {match.history.filter(set=>set.winner==='blue').length+Number(match.winner==='blue')} × {match.history.filter(set=>set.winner==='orange').length+Number(match.winner==='orange')}</Text>:match.winner&&<Small label="Próximo set ▶" onPress={next} color={C.lime} style={s.footerButton}/>}
 </View>
 <Modal visible={authorTeam!==null} transparent animationType="fade" supportedOrientations={['portrait','landscape']} onRequestClose={()=>setAuthorTeam(null)}>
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
 root:{flex:1,paddingHorizontal:10,paddingVertical:5,gap:6},
 stats:{flexDirection:'row',alignItems:'center',borderRadius:15,backgroundColor:C.panel,
  borderWidth:3,...metalBorder,paddingVertical:4,paddingHorizontal:6,gap:3},
 compactStats:{paddingVertical:2},
 stat:{flex:1,minWidth:0,alignItems:'center',borderRightWidth:1,borderRightColor:C.metalShadow,paddingHorizontal:2},
 statLabel:{color:C.muted,fontSize:12,fontWeight:'800',maxWidth:'100%'},
 statValue:{color:C.lime,fontSize:24,fontWeight:'900',fontVariant:['tabular-nums']},
 iconButton:{flex:0,minWidth:44,paddingHorizontal:8},
 cards:{flex:1,gap:8,minHeight:0},
 horizontal:{flexDirection:'row',gap:10},
 team:{flex:1,minWidth:0,minHeight:0,borderWidth:5,...metalBorder,borderRadius:18,
  backgroundColor:C.panel,padding:7,overflow:'hidden'},
 compactTeam:{padding:4},
 teamName:{fontSize:34,fontWeight:'900',fontStyle:'italic',textAlign:'center',paddingHorizontal:5},
 compactTeamName:{fontSize:23},
 touch:{flex:1,minHeight:0,justifyContent:'center',alignItems:'center',borderRadius:10},
 number:{color:C.white,fontWeight:'900',fontVariant:['tabular-nums'],includeFontPadding:false,
  textAlign:'center',fontStyle:'italic',width:'100%',paddingHorizontal:4},
 hint:{color:C.muted,fontSize:13,lineHeight:18,textAlign:'center',maxWidth:'100%'},
 compactHint:{fontSize:11,lineHeight:14},
 controls:{flexDirection:'row',gap:6},
 small:{flex:1,minHeight:36,borderRadius:10,borderWidth:2,...metalBorder,backgroundColor:C.surface,
  paddingHorizontal:6,justifyContent:'center',alignItems:'center'},
 smallText:{fontWeight:'900',fontSize:16,textAlign:'center'},
 footer:{flexDirection:'row',alignItems:'center',gap:6,minHeight:36},
 footerButton:{flex:0,minWidth:76,paddingHorizontal:10},
 result:{color:C.white,fontSize:19,fontWeight:'900'},
 shade:{flex:1,backgroundColor:'rgba(12,5,22,.82)',justifyContent:'center',alignItems:'center',padding:18},
 dialog:{width:'100%',maxWidth:450,padding:14,borderRadius:18,borderWidth:2,...metalBorder,backgroundColor:C.panel,gap:8},
 dialogTitle:{color:C.white,fontSize:20,fontWeight:'900'},
 dialogHint:{color:C.muted,fontSize:13},
 athletes:{flexDirection:'row',flexWrap:'wrap',gap:6,paddingVertical:4},
 athlete:{width:'31%',borderWidth:1,borderRadius:9,padding:6,alignItems:'center'},
 shirt:{fontSize:20,fontWeight:'900'},
 athleteName:{color:C.white,fontSize:12,maxWidth:'100%'}
});
