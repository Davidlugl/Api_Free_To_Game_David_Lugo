import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { registerUser } from '../../src/services/api';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const router = useRouter();

  const handleRegister = async () => {
    if (password !== confirm) {
      Alert.alert('Error', 'Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    try {
      const { user, token } = await registerUser({ name, email, password });
      login(user, token);
    } catch (error) {
      Alert.alert('Error', error.message);
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.title}>Crear cuenta</Text>

      <TextInput
        style={styles.input}
        placeholder="Nombre"
        placeholderTextColor="#8c8c8c"
        value={name}
        onChangeText={setName}
        maxLength={60}
      />
      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#8c8c8c"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña (mínimo 8 caracteres)"
        placeholderTextColor="#8c8c8c"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TextInput
        style={styles.input}
        placeholder="Repite la contraseña"
        placeholderTextColor="#8c8c8c"
        value={confirm}
        onChangeText={setConfirm}
        secureTextEntry
      />

      <TouchableOpacity style={styles.button} onPress={handleRegister} disabled={loading}>
        <Text style={styles.buttonText}>{loading ? 'Creando cuenta...' : 'Suscribirme gratis'}</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.loginLink} onPress={() => router.replace('/login')}>
        <Text style={styles.linkText}>¿Ya tienes cuenta? Inicia sesión.</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f1923' },
  content: { flexGrow: 1, justifyContent: 'center', padding: 30 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ece8e1',
    marginBottom: 35,
    textTransform: 'uppercase',
    borderLeftWidth: 4,
    borderLeftColor: '#ff4655',
    paddingLeft: 15,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    color: '#ece8e1',
    padding: 18,
    marginBottom: 20,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  button: { backgroundColor: '#ff4655', padding: 20, alignItems: 'center', marginTop: 10 },
  buttonText: {
    color: '#ece8e1',
    fontSize: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  loginLink: { marginTop: 30, alignItems: 'center' },
  linkText: { color: '#ff4655', fontSize: 14, fontWeight: 'bold' },
});
