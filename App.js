3
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Vibration,
} from 'react-native';
import * as Speech from 'expo-speech';

export default function App() {
  const [blue, setBlue] = useState(0);
  const [red, setRed] = useState(0);
  const [setNumber, setSetNumber] = useState(1);
  const [target, setTarget] = useState(21);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [setFinished, setSetFinished] = useState(false);
  const announced = useRef(false);

  useEffect(() => {
    let timer;
    if (running && !setFinished) {
      timer = setInterval(() => {
        setSeconds(s => s + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [running, setFinished]);

  const speak = (message) => {
    if (voiceOn) {
      Speech.stop();
      Speech.speak(message, {
        language: 'pt-BR',
        rate: 0.9,
        pitch: 1,
      });
    }
  };

  const whistle = () => {
    Vibration.vibrate([0, 300, 150, 300]);
    speak('Fim de set!');
  };

  useEffect(() => {
    if (setFinished || announced.current) return;

    if (blue >= target || red >= target) {
      const winner = blue >= target ? 'Equipe Azul' : 'Equipe Vermelha';

      setSetFinished(true);
      setRunning(false);
      announced.current = true;

      Vibration.vibrate([0, 400, 200, 400, 200, 700]);

      if (voiceOn) {
        Speech.stop();
        Speech.speak(
          `Fim de set! ${winner} venceu o set! Parabéns! Preparem-se para o próximo set!`,
          { language: 'pt-BR', rate: 0.9 }
        );
      }
    }
  }, [blue, red, target, setFinished, voiceOn]);

  const formatTime = () => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const nextSet = () => {
    setBlue(0);
    setRed(0);
    setSeconds(0);
    setRunning(false);
    setSetFinished(false);
    announced.current = false;
    setSetNumber(n => n + 1);

    speak(`Vamos iniciar o set número ${setNumber + 1}! Boa partida!`);
  };

  const resetMatch = () => {
    setBlue(0);
    setRed(0);
    setSeconds(0);
    setSetNumber(1);
    setRunning(false);
    setSetFinished(false);
    announced.current = false;
    Speech.stop();
  };

  const changeTarget = (value) => {
    setTarget(value);
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.logo}>RESENHA VÔLEI</Text>
      <Text style={styles.slogan}>SAQUE, BLOQUEIO E RESENHA!</Text>

      <View style={styles.header}>
        <Text style={styles.set}>SET {setNumber}</Text>
        <Text style={styles.timer}>{formatTime()}</Text>
        <Text style={styles.target}>PONTUAÇÃO: {target}</Text>
      </View>

      <View style={styles.scoreContainer}>
        <View style={[styles.team, styles.blueTeam]}>
          <Text style={styles.teamName}>AZUL</Text>
          <Text style={styles.score}>{blue}</Text>

          <TouchableOpacity
            style={styles.plus}
            onPress={() => !setFinished && setBlue(p => p + 1)}
            disabled={setFinished}
          >
            <Text style={styles.buttonText}>+ PONTO</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.minus}
            onPress={() => setBlue(p => Math.max(0, p - 1))}
          >
            <Text style={styles.buttonText}>− RETIRAR</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.team, styles.redTeam]}>
          <Text style={styles.teamName}>VERMELHO</Text>
          <Text style={styles.score}>{red}</Text>

          <TouchableOpacity
            style={styles.plus}
            onPress={() => !setFinished && setRed(p => p + 1)}
            disabled={setFinished}
          >
            <Text style={styles.buttonText}>+ PONTO</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.minus}
            onPress={() => setRed(p => Math.max(0, p - 1))}
          >
            <Text style={styles.buttonText}>− RETIRAR</Text>
          </TouchableOpacity>
        </View>
      </View>

      {setFinished && (
        <Text style={styles.finished}>
          SET ENCERRADO!
        </Text>
      )}

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>CONFIGURAÇÃO DO SET</Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={styles.smallButton}
            onPress={() => changeTarget(Math.max(1, target - 1))}
          >
            <Text style={styles.buttonText}>−</Text>
          </TouchableOpacity>

          <Text style={styles.targetValue}>{target} PONTOS</Text>

          <TouchableOpacity
            style={styles.smallButton}
            onPress={() => changeTarget(target + 1)}
          >
            <Text style={styles.buttonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>CRONÔMETRO</Text>

        <View style={styles.row}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => setRunning(!running)}
            disabled={setFinished}
          >
            <Text style={styles.buttonText}>
              {running ? 'PAUSAR' : 'INICIAR'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              setRunning(false);
              setSeconds(0);
            }}
          >
            <Text style={styles.buttonText}>ZERAR</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.panel}>
        <Text style={styles.panelTitle}>LOCUTOR INTELIGENTE</Text>

        <View style={styles.row}>
          <Text style={styles.voiceText}>NARRAÇÃO E APITOS</Text>
          <Switch
            value={voiceOn}
            onValueChange={setVoiceOn}
            trackColor={{ false: '#555', true: '#00BFCB' }}
          />
        </View>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => speak('Teste de áudio do Resenha Vôlei!')}
        >
          <Text style={styles.buttonText}>TESTAR VOZ</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.nextButton}
        onPress={nextSet}
      >
        <Text style={styles.buttonText}>INICIAR PRÓXIMO SET</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.resetButton}
        onPress={resetMatch}
      >
        <Text style={styles.buttonText}>REINICIAR PARTIDA</Text>
      </TouchableOpacity>

      <Text style={styles.footer}>RESENHA VÔLEI • 6 CONTRA 6</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#071321',
    padding: 18,
    paddingTop: 45,
    paddingBottom: 40,
  },
  logo: {
    color: '#12D2D6',
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: 2,
  },
  slogan: {
    color: '#F5A623',
    textAlign: 'center',
    fontSize: 11,
    marginBottom: 25,
    letterSpacing: 2,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#12263B',
    padding: 18,
    borderRadius: 15,
    marginBottom: 18,
  },
  set: {
    color: '#F5A623',
    fontSize: 20,
    fontWeight: 'bold',
  },
  timer: {
    color: 'white',
    fontSize: 38,
    fontWeight: 'bold',
    marginVertical: 5,
  },
  target: {
    color: '#12D2D6',
    fontWeight: 'bold',
  },
  scoreContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  team: {
    flex: 1,
    padding: 14,
    borderRadius: 15,
    alignItems: 'center',
  },
  blueTeam: {
    backgroundColor: '#124B78',
  },
  redTeam: {
    backgroundColor: '#762D37',
  },
  teamName: {
    color: 'white',
    fontSize: 17,
    fontWeight: 'bold',
  },
  score: {
    color: 'white',
    fontSize: 65,
    fontWeight: '900',
    marginVertical: 8,
  },
  plus: {
    backgroundColor: '#12BFCB',
    padding: 12,
    borderRadius: 9,
    width: '100%',
    alignItems: 'center',
    marginBottom: 8,
  },
  minus: {
    backgroundColor: '#26394C',
    padding: 10,
    borderRadius: 9,
    width: '100%',
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  panel: {
    backgroundColor: '#12263B',
    padding: 15,
    borderRadius: 13,
    marginTop: 17,
  },
  panelTitle: {
    color: '#12D2D6',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginVertical: 5,
  },
  smallButton: {
    backgroundColor: '#F5A623',
    padding: 12,
    borderRadius: 9,
    minWidth: 45,
    alignItems: 'center',
  },
  targetValue: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 18,
  },
  actionButton: {
    backgroundColor: '#176B83',
    padding: 13,
    borderRadius: 9,
    flex: 1,
    alignItems: 'center',
    marginTop: 8,
  },
  voiceText: {
    color: 'white',
    flex: 1,
    fontWeight: 'bold',
  },
  nextButton: {
    backgroundColor: '#D88B18',
    padding: 17,
    borderRadius: 12,
    marginTop: 20,
  },
  resetButton: {
    backgroundColor: '#34485C',
    padding: 14,
    borderRadius: 12,
    marginTop: 10,
  },
  finished: {
    color: '#F5A623',
    fontSize: 23,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 18,
  },
  footer: {
    color: '#71869B',
    textAlign: 'center',
    marginTop: 25,
  },
});
