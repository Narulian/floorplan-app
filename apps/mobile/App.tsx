import { StatusBar } from 'expo-status-bar'
import { StyleSheet, Text, View } from 'react-native'

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>FLOORPLAN STUDIO</Text>
      <Text style={styles.title}>Tu espacio,{ '\n' }bien medido.</Text>
      <Text style={styles.description}>La captura manual asistida estará disponible en una fase posterior.</Text>
      <StatusBar style="auto" />
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 28,
    backgroundColor: '#f3f7f4',
  },
  eyebrow: {
    color: '#df7950',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  title: {
    marginTop: 12,
    color: '#123b4a',
    fontSize: 36,
    fontWeight: '700',
  },
  description: {
    maxWidth: 300,
    marginTop: 18,
    color: '#58717a',
    fontSize: 16,
    lineHeight: 24,
  },
})
