import { useState, useEffect } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Dimensions, SafeAreaView } from 'react-native'
import { router } from 'expo-router'
import AsyncStorage from '@react-native-async-storage/async-storage'

const { width } = Dimensions.get('window')
const API = 'http://192.168.0.4:3000'
const CORES = ['#2563eb', '#16a34a', '#ea580c', '#9333ea']
const LETRAS = ['A', 'B', 'C', 'D']

export default function Jogar() {
  const [perguntas, setPerguntas] = useState([])
  const [pergunta, setPergunta] = useState(null)
  const [indice, setIndice] = useState(0)
  const [quizId, setQuizId] = useState(null) // Adicionado estado para o ID

  const [selecionada, setSelecionada] = useState(null)
  const [resultado, setResultado] = useState(null)
  const [tempo, setTempo] = useState(0)
  const [aguardando, setAguardando] = useState(true)
  const [carregando, setCarregando] = useState(true)

  // 1. CARREGAMENTO INICIAL
  useEffect(() => {
    async function carregarQuiz() {
      try {
        const idSalvo = await AsyncStorage.getItem('quizId')
        if (!idSalvo) { router.replace('/'); return }
        setQuizId(idSalvo)

        const res = await fetch(`${API}/api/quiz/${idSalvo}`)
        const data = await res.json()

        if (data.perguntas && data.perguntas.length > 0) {
          setPerguntas(data.perguntas)
          setPergunta(data.perguntas[0])
          setTempo(data.perguntas[0].tempo)
        }
      } catch (error) {
        console.error("Erro ao carregar quiz:", error)
      } finally {
        setCarregando(false)
      }
    }
    carregarQuiz()
  }, [])

  // 2. MONITORAMENTO (POLLING)
    useEffect(() => {
      if (!quizId || perguntas.length === 0) return;
      let isMounted = true;

      const verificarStatus = async () => {
        try {
          const res = await fetch(`${API}/api/quiz/${quizId}/controle`);
          const data = await res.json();
          const estado = data.estado || {};

          if (!isMounted) return;

          console.log(`[Status] Rodando: ${estado.rodando} | Indice: ${estado.indice} | Finalizado: ${estado.finalizado}`);

          // 1. CHECAGEM DE FIM (Ajustada para ser mais rigorosa)
          // Só vai para a tela final se o organizador marcou EXPLICITAMENTE como finalizado
          if (estado.finalizado == 1 || estado.finalizado === true) {
            console.log("🏁 Quiz finalizado pelo servidor.");
            router.replace('/fim');
            return;
          }

          // 2. LÓGICA DE JOGO
          const jogoIniciado = estado.rodando == 1 || estado.rodando === true || estado.rodando === "1";

          if (jogoIniciado) {
            // Se o índice no servidor for maior que o que temos, mas não finalizado,
            // apenas mostre a última ou fique em espera, não saia do app.
            if (estado.indice < perguntas.length) {
              if (estado.indice !== indice) {
                setIndice(estado.indice);
                setPergunta(perguntas[estado.indice]);
                setSelecionada(null);
                setResultado(null);
              }
              setAguardando(false);
            } else {
              // Se o índice estourou mas não foi marcado "finalizado", fica em espera
              setAguardando(true);
            }

            if (estado.inicio) {
              const agora = Date.now();
              const decorrido = Math.floor((agora - Number(estado.inicio)) / 1000);
              const tempoTotal = perguntas[estado.indice]?.tempo || 20;
              setTempo(Math.max(0, tempoTotal - decorrido));
            }
          } else {
            // Se não está rodando, volta para a espera
            setAguardando(true);
            if (estado.indice !== indice && estado.indice < perguntas.length) {
              setIndice(estado.indice);
              setPergunta(perguntas[estado.indice]);
            }
          }
        } catch (error) {
          console.warn("Falha na conexão de status.");
        }
      };

      const interval = setInterval(verificarStatus, 1500);
      return () => { isMounted = false; clearInterval(interval); };
    }, [quizId, indice, perguntas]);

  // 3. ENVIAR RESPOSTA
  async function responder(opcao) {
    if (selecionada || aguardando || tempo <= 0) return
    setSelecionada(opcao.id)

    try {
      const participanteId = await AsyncStorage.getItem('participanteId')

      const resC = await fetch(`${API}/api/quiz/${quizId}/controle`)
      const dataC = await resC.json()
      const decorrido = Math.floor((Date.now() - dataC.estado.inicio) / 1000)

      const r = await fetch(`${API}/api/quiz/responder`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          participanteId,
          perguntaId: pergunta.id,
          opcaoId: opcao.id,
          tempoResposta: decorrido
        })
      })

      const resData = await r.json()
      setResultado(resData)
    } catch (error) {
      console.error("Erro ao enviar resposta:", error)
    }
  }

  if (carregando) {
    return (
      <View style={s.center}>
        <ActivityIndicator color="#3b82f6" size="large" />
      </View>
    )
  }

  if (aguardando) {
    return (
      <View style={s.center}>
        <View style={s.waitIcon}><Text style={{ fontSize: 40 }}>⏳</Text></View>
        <Text style={s.tituloEspera}>Aguarde o Início</Text>
        <Text style={s.textoEspera}>O organizador vai soltar a pergunta no telão...</Text>
        <Text style={s.infoProgresso}>Questão {indice + 1} de {perguntas.length}</Text>
      </View>
    )
  }

  return (
    <SafeAreaView style={s.container}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.subHeader}>Pergunta {indice + 1} de {perguntas.length}</Text>
          <View style={s.barraFundo}>
            <View style={[s.barraFill, { width: `${(tempo / (pergunta?.tempo || 20)) * 100}%` }]} />
          </View>
        </View>
        <Text style={[s.timer, tempo <= 5 && s.timerPerigo]}>{tempo}s</Text>
      </View>

      <View style={s.card}>
        <Text style={s.perguntaTexto}>{pergunta?.texto}</Text>
      </View>

      <View style={s.opcoesGrid}>
        {pergunta?.opcoes.map((opcao, i) => (
          <TouchableOpacity
            key={opcao.id}
            activeOpacity={0.8}
            style={[
              s.opcaoBtn,
              { backgroundColor: CORES[i] },
              selecionada && selecionada !== opcao.id && s.opcaoApagada,
              selecionada === opcao.id && s.opcaoSelecionada
            ]}
            onPress={() => responder(opcao)}
            disabled={!!selecionada || tempo <= 0}
          >
            <View style={s.letraBloco}>
              <Text style={s.letraTexto}>{LETRAS[i]}</Text>
            </View>
            <Text style={s.opcaoTexto} numberOfLines={3}>{opcao.texto}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {resultado && (
        <View style={[s.feedbackCard, resultado.correta ? s.bgCerto : s.bgErrado]}>
          <Text style={s.feedbackTitulo}>{resultado.correta ? 'CERTO! 🚀' : 'ERROU! ❌'}</Text>
          <Text style={s.feedbackSub}>{resultado.correta ? `+${resultado.pontos} pontos` : 'Mais sorte na próxima!'}</Text>
        </View>
      )}
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#030712', padding: 20 },
  center: { flex: 1, backgroundColor: '#030712', justifyContent: 'center', alignItems: 'center', padding: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 40 },
  subHeader: { color: '#9ca3af', fontSize: 14, marginBottom: 8, fontWeight: '700' },
  timer: { color: '#fff', fontSize: 36, fontWeight: '900', marginLeft: 15 },
  timerPerigo: { color: '#ef4444' },
  barraFundo: { backgroundColor: '#1f2937', borderRadius: 10, height: 10, width: '100%' },
  barraFill: { backgroundColor: '#3b82f6', height: 10, borderRadius: 10 },
  card: { backgroundColor: '#111827', borderRadius: 24, padding: 24, minHeight: 140, justifyContent: 'center', marginBottom: 20, borderWidth: 1, borderColor: '#1f2937' },
  perguntaTexto: { color: '#fff', fontSize: 20, fontWeight: '700', textAlign: 'center', lineHeight: 28 },
  opcoesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  opcaoBtn: { width: '48%', height: 100, borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  opcaoApagada: { opacity: 0.2 },
  opcaoSelecionada: { borderWidth: 3, borderColor: '#fff' },
  letraBloco: { backgroundColor: 'rgba(0,0,0,0.25)', width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  letraTexto: { color: '#fff', fontSize: 24, fontWeight: '900' },
  opcaoTexto: { color: '#fff', fontSize: 15, fontWeight: 'bold', flex: 1 },
  feedbackCard: { position: 'absolute', bottom: 30, left: 20, right: 20, borderRadius: 24, padding: 24, alignItems: 'center', elevation: 20 },
  bgCerto: { backgroundColor: '#16a34a' },
  bgErrado: { backgroundColor: '#dc2626' },
  feedbackTitulo: { color: '#fff', fontSize: 32, fontWeight: '900' },
  feedbackSub: { color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '700' },
  waitIcon: { width: 100, height: 100, backgroundColor: '#1e293b', borderRadius: 50, alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  tituloEspera: { color: '#fff', fontSize: 28, fontWeight: '900', marginBottom: 10 },
  textoEspera: { color: '#9ca3af', fontSize: 16, textAlign: 'center' },
  infoProgresso: { color: '#3b82f6', marginTop: 30, fontWeight: '900' }
});