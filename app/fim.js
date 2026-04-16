import { useEffect, useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, Dimensions } from 'react-native'
import { router } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'

const { width } = Dimensions.get('window')
const API = 'http://192.168.0.4:3000'

export default function Fim() {
  const [nome, setNome] = useState('')
  const [pontos, setPontos] = useState(0)
  const [posicao, setPosicao] = useState(0)
  const [placar, setPlacar] = useState([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    async function carregar() {
      try {
        const nomeJogador = await AsyncStorage.getItem('nomeJogador') || 'Jogador'
        const quizId = await AsyncStorage.getItem('quizId')
        const participanteId = await AsyncStorage.getItem('participanteId')
        setNome(nomeJogador)

        const res = await fetch(`${API}/api/quiz/${quizId}/placar`)
        const data = await res.json()
        const placarData = data.placar || []

        // Formata o placar garantindo que pontos sejam números
        const placarFormatado = placarData.map(p => ({
          ...p,
          pontos: parseInt(p.pontos) || 0
        }))

        setPlacar(placarFormatado)

        const idx = placarFormatado.findIndex(p => p.id === participanteId)
        if (idx !== -1) {
          setPosicao(idx + 1)
          setPontos(placarFormatado[idx].pontos)
        }
      } catch (error) {
        console.error("Erro ao carregar placar final:", error)
      } finally {
        setCarregando(false)
      }
    }
    carregar()
  }, [])

  async function jogarNovamente() {
    // Limpamos apenas o necessário para permitir novo login
    await AsyncStorage.multiRemove(['quizId', 'participanteId', 'nomeJogador'])
    router.replace('/')
  }

  if (carregando) {
    return (
      <View style={s.center}>
        <ActivityIndicator color="#3b82f6" size="large" />
      </View>
    )
  }

  return (
    <ScrollView style={s.container} contentContainerStyle={s.content}>
      {/* Cabeçalho de Vitória */}
      <View style={s.header}>
        <Text style={s.emoji}>🏆</Text>
        <Text style={s.titulo}>Mandou bem,{"\n"}{nome}!</Text>
      </View>

      {/* Card de Pontuação Principal */}
      <View style={s.scoreCard}>
        <Text style={s.cardLabel}>SUA PONTUAÇÃO</Text>
        <Text style={s.pontosGrande}>{pontos}</Text>
        <View style={s.badgePosicao}>
          <Text style={s.badgeTexto}>#{posicao} NO RANKING</Text>
        </View>
      </View>

      {/* Lista do Placar */}
      <View style={s.placarWrapper}>
        <Text style={s.placarTitulo}>Classificação Geral</Text>
        {placar.slice(0, 8).map((p, i) => (
          <View
            key={p.id}
            style={[
              s.placarItem,
              p.nome === nome && s.meuItem // Destaca o próprio jogador na lista
            ]}
          >
            <View style={[s.rankCirculo, i === 0 && s.rankOuro]}>
              <Text style={s.rankTexto}>{i + 1}</Text>
            </View>
            <Text style={s.placarNome} numberOfLines={1}>{p.nome}</Text>
            <Text style={s.placarPontos}>{p.pontos} pts</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity style={s.btnPrincipal} onPress={jogarNovamente}>
        <Text style={s.btnTexto}>Sair do Quiz</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712' },
  content: { padding: 20, alignItems: 'center', paddingTop: 60 },
  center: { flex: 1, backgroundColor: '#030712', justifyContent: 'center', alignItems: 'center' },

  header: { alignItems: 'center', marginBottom: 30 },
  emoji: { fontSize: 64, marginBottom: 10 },
  titulo: { color: '#fff', fontSize: 28, fontWeight: '900', textAlign: 'center', lineHeight: 34 },

  scoreCard: {
    backgroundColor: '#111827',
    borderRadius: 32,
    padding: 30,
    alignItems: 'center',
    width: '100%',
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 24,
    elevation: 10,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.1,
    shadowRadius: 20
  },
  cardLabel: { color: '#9ca3af', fontSize: 14, fontWeight: '800', letterSpacing: 1.5 },
  pontosGrande: { color: '#fff', fontSize: 72, fontWeight: '900', marginVertical: 10 },
  badgePosicao: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b82f6'
  },
  badgeTexto: { color: '#3b82f6', fontWeight: '900', fontSize: 14 },

  placarWrapper: { width: '100%', marginBottom: 30 },
  placarTitulo: { color: '#fff', fontSize: 18, fontWeight: '800', marginBottom: 16, marginLeft: 4 },
  placarItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1e293b'
  },
  meuItem: { borderColor: '#3b82f6', backgroundColor: '#1e293b' },
  rankCirculo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  rankOuro: { backgroundColor: '#eab308' },
  rankTexto: { color: '#fff', fontWeight: '900', fontSize: 14 },
  placarNome: { color: '#fff', flex: 1, fontSize: 16, fontWeight: '600' },
  placarPontos: { color: '#3b82f6', fontWeight: '800', fontSize: 16 },

  btnPrincipal: {
    backgroundColor: '#2563eb',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#2563eb',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5
  },
  btnTexto: { color: '#fff', fontSize: 18, fontWeight: '900' }
})