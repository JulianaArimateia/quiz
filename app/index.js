                                     // app/index.js
                                     import { useState } from 'react'
                                     import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
                                     import { router } from 'expo-router'
                                     import AsyncStorage from '@react-native-async-storage/async-storage'

                                     const API = 'http://192.168.0.4:3000'

                                     export default function Home() {
                                       const [pin, setPin] = useState('')
                                       const [nome, setNome] = useState('')
                                       const [erro, setErro] = useState('')
                                       const [carregando, setCarregando] = useState(false)

                                       async function entrar() {
                                         if (!pin || !nome) { setErro('Preencha o PIN e seu nome'); return }
                                         setCarregando(true)
                                         setErro('')

                                         try {
                                           const res = await fetch(`${API}/api/quiz/entrar`, {
                                             method: 'POST',
                                             headers: { 'Content-Type': 'application/json' },
                                             body: JSON.stringify({ pin, nome })
                                           })
                                           const data = await res.json()

                                           if (!res.ok) { setErro(data.erro || 'PIN inválido'); setCarregando(false); return }

                                           await AsyncStorage.setItem('participanteId', data.participanteId)
                                           await AsyncStorage.setItem('quizId', data.quizId)
                                           await AsyncStorage.setItem('nomeJogador', nome)

                                           router.push('/jogar')
                                         } catch (e) {
                                           setErro('Erro ao conectar ao servidor')
                                           setCarregando(false)
                                         }
                                       }

                                       return (
                                         <View style={s.container}>
                                           <Text style={s.titulo}>Quiz Interativo</Text>
                                           <Text style={s.sub}>Digite o PIN da sala para entrar</Text>

                                           <TextInput
                                             style={s.pinInput}
                                             placeholder="PIN da sala"
                                             placeholderTextColor="#6b7280"
                                             value={pin}
                                             onChangeText={setPin}
                                             keyboardType="number-pad"
                                             maxLength={6}
                                           />

                                           <TextInput
                                             style={s.input}
                                             placeholder="Seu nome"
                                             placeholderTextColor="#6b7280"
                                             value={nome}
                                             onChangeText={setNome}
                                           />

                                           {erro ? <Text style={s.erro}>{erro}</Text> : null}

                                           <TouchableOpacity style={s.btn} onPress={entrar} disabled={carregando}>
                                             {carregando
                                               ? <ActivityIndicator color="#fff" />
                                               : <Text style={s.btnText}>Entrar na sala</Text>
                                             }
                                           </TouchableOpacity>
                                         </View>
                                       )
                                     }

                                     const s = StyleSheet.create({
                                       container: { flex: 1, backgroundColor: '#030712', justifyContent: 'center', padding: 24, gap: 12 },
                                       titulo: { color: '#fff', fontSize: 28, fontWeight: '600', textAlign: 'center', marginBottom: 4 },
                                       sub: { color: '#9ca3af', fontSize: 14, textAlign: 'center', marginBottom: 12 },
                                       pinInput: { backgroundColor: '#111827', color: '#fff', borderRadius: 16, padding: 20, fontSize: 28, textAlign: 'center', letterSpacing: 8 },
                                       input: { backgroundColor: '#111827', color: '#fff', borderRadius: 16, padding: 16, fontSize: 16 },
                                       erro: { color: '#f87171', textAlign: 'center', fontSize: 14 },
                                       btn: { backgroundColor: '#2563eb', borderRadius: 16, padding: 18, alignItems: 'center', marginTop: 8 },
                                       btnText: { color: '#fff', fontSize: 16, fontWeight: '600' }
                                     })