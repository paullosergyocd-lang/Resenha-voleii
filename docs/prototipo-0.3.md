# Resenha Vôlei — protótipo 0.3

**Saque, bloqueio e resenha!**

Android / Expo SDK 56. Placar manual, correção, cronômetro, locução ao terminar o set, cadastro local de 12 atletas, fundo recortado da referência escolhida (resolução reduzida para o protótipo), seleção de fundo e câmera com seis pontos de calibração manual. Histórico e calibração ficam na sessão; nomes e fundo ficam no dispositivo. Ditado pelo teclado e confirmação do comando; não escuta contínua.

`src/engine.js` é o motor de regras independente. Recebe eventos já confirmados de um futuro detector; não interpreta frames nem está conectado a um modelo de IA. A função `rallyEvent` não decide eventos incertos. Testes: `npm test`. Para instalar dependências: `npm install` e `npx expo install --check`. Para executar: `npx expo start`. Para APK: configurar projeto e credenciais Expo EAS, depois `npx eas-cli build --platform android --profile preview`. Não há APK compilado nem teste físico ainda.

Próxima fase: capturar frames com módulo nativo, detectar bola/atletas/números, estimar contatos e planos de quadra, validar lances e integrar o motor. Comandos contínuos requerem integração nativa e testes. Correções ficam no log da sessão; não há treinamento automático. Não subir dados pessoais ou vídeos dos atletas a este repositório público.
