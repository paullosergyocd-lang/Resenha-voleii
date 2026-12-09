import React from 'react';
import {Modal, Pressable, ScrollView, StatusBar, StyleSheet, Text, View} from 'react-native';
import {colors, metalBorder} from '../src/theme';

const groups = [
  {title: 'Partida', items: [
    ['placar', 'Placar'],
    ['detalhes', 'Detalhes da partida'],
    ['jogadores', 'Atletas e camisetas'],
  ]},
  {title: 'Câmera e vídeos', items: [
    ['camera', 'Câmera e quadra'],
    ['galeria', 'Galeria de vídeos'],
  ]},
  {title: 'Preferências', items: [
    ['audio', 'Central de áudio'],
    ['ajustes', 'Ajustes'],
  ]},
];

export default function SideMenu({visible, tab, scoreboard, onClose, onSelect}) {
  return (
    <Modal visible={visible} transparent animationType="fade"
      supportedOrientations={['portrait', 'landscape']} onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu"
          onPress={onClose} style={StyleSheet.absoluteFill} />
        <ScrollView accessibilityViewIsModal style={styles.drawer}
          contentContainerStyle={[styles.content, {paddingTop: 12 + (scoreboard ? 0 : StatusBar.currentHeight || 0)}]}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Resenha Vôlei</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar menu"
              onPress={onClose} style={styles.close}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>
          {groups.map(({title, items}) => (
            <View key={title} style={styles.group}>
              <Text accessibilityRole="header" style={styles.groupTitle}>{title}</Text>
              {items.map(([key, label]) => (
                <Pressable key={key} accessibilityRole="button" accessibilityState={{selected: tab === key}}
                  onPress={() => onSelect(key)} style={[styles.item, tab === key && styles.selected]}>
                  <Text style={[styles.itemText, tab === key && styles.selectedText]}>{label}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {flex: 1, flexDirection: 'row', backgroundColor: 'rgba(12,5,22,.76)'},
  drawer: {flexGrow: 0, width: '82%', maxWidth: 352, backgroundColor: colors.bg,
    borderRightWidth: 3, borderRightColor: metalBorder.borderRightColor},
  content: {paddingHorizontal: 16, paddingBottom: 24, gap: 16},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8},
  title: {flexShrink: 1, color: colors.white, fontSize: 23, fontWeight: '900'},
  close: {width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.panel, borderRadius: 10, borderWidth: 1, ...metalBorder},
  closeText: {color: colors.white, fontSize: 25, fontWeight: '800'},
  group: {gap: 5},
  groupTitle: {color: colors.muted, fontSize: 13, fontWeight: '800', marginBottom: 2},
  item: {minHeight: 46, justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 8, borderWidth: 1, borderColor: colors.metalShadow, backgroundColor: colors.panel},
  selected: {borderColor: colors.lime, backgroundColor: colors.selected},
  itemText: {color: colors.white, fontSize: 17, fontWeight: '700'},
  selectedText: {color: colors.lime},
});
