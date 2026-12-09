import React from 'react';
import {Alert,Switch,Text,View} from 'react-native';
import {colors} from '../src/theme';
import {samples} from '../src/voiceBank';

const categories=[
 ['enabled','Áudio do aplicativo'],
 ['voice','Locução Felipe Leão'],
 ['opening','Abertura do set'],
 ['commands','Respostas aos comandos de voz'],
 ['point','Locução a cada ponto'],
 ['setEnd','Locução no fim do set'],
 ['matchEnd','Locução no fim da partida'],
 ['effects','Efeitos do placar'],
 ['music','Música'],
];

export default function AudioSettings({sound,Btn,Panel,styles}){
 const choose=()=>sound.chooseMusic().catch(()=>Alert.alert('Música','Não foi possível abrir o arquivo.'));
 return <>
  <Panel title="CENTRAL DE ÁUDIO">
   {categories.map(([key,label])=><View key={key} style={styles.row}>
    <Text style={[styles.help,{flex:1}]}>{label}</Text>
    <Switch accessibilityLabel={label} trackColor={{false: colors.metalShadow, true: colors.selected}}
      thumbColor={sound.prefs[key] ? colors.lime : colors.silver} value={sound.prefs[key]} onValueChange={value=>sound.toggle(key,value)}/>
   </View>)}
   <Text style={styles.help}>A locução usa frases gravadas. O placar completo e os nomes personalizados aparecem na tela.</Text>
   <Text style={styles.help}>{sound.prefs.musicFile?.name||'Escolha um arquivo de áudio do aparelho para tocar música.'}</Text>
   <Btn label="ESCOLHER MÚSICA" onPress={choose}/>
  </Panel>
  <Panel title="AMOSTRAS DO LOCUTOR">
   <Text style={styles.help}>Felipe Leão • áudios de teste elevenlabs.io • uso não comercial.</Text>
   <Btn label="PARAR AMOSTRA" onPress={sound.stop}/>
   {samples.map(([key,label])=><Btn key={key} label={'▶ '+label} disabled={!sound.prefs.enabled||!sound.prefs.voice} onPress={()=>sound.play('preview',key,true)}/>)}
  </Panel>
 </>;
}
