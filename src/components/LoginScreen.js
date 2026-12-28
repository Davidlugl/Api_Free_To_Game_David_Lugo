import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView
} from 'react-native';
import { useRouter } from 'expo-router';
import { loginUser } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isFocused, setIsFocused] = useState(null);
  const [loading, setLoading] = useState(false);
  const login = useAuthStore((state) => state.login);
  const router = useRouter();

  const handleLogin = async () => {
    setLoading(true);
    try {
      const { user, token } = await loginUser({ email, password, remember: true });
      login(user, token);
    } catch (error) {
      const hint = error.status === 401 ? '\nCuenta de prueba: admin@mail.com / 123456' : '';
      Alert.alert('Error', error.message + hint);
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <View style={styles.overlay}>
          {/* Logo simulado */}
          <View style={styles.header}>
            <Text style={styles.logoText}>API MOVIE</Text>
          </View>

          <View style={styles.authContainer}>
            <View style={styles.loginCard}>
              <Text style={styles.title}>Iniciar sesión</Text>

              <TextInput
                style={[
                  styles.input,
                  isFocused === 'email' && styles.inputFocused
                ]}
                placeholder="Email"
                keyboardType="email-address"
                placeholderTextColor="#8c8c8c"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setIsFocused('email')}
                onBlur={() => setIsFocused(null)}
                autoCapitalize="none"
              />

              <TextInput
                style={[
                  styles.input,
                  isFocused === 'password' && styles.inputFocused
                ]}
                placeholder="Contraseña"
                placeholderTextColor="#8c8c8c"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setIsFocused('password')}
                onBlur={() => setIsFocused(null)}
                secureTextEntry
              />

              <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
                <Text style={styles.buttonText}>{loading ? 'Entrando...' : 'Iniciar sesión'}</Text>
              </TouchableOpacity>

              <View style={styles.footerLinks}>
                <Text style={styles.footerText}>¿Primera vez en Api Movie?</Text>
                <TouchableOpacity onPress={() => router.push('/register')}>
                  <Text style={styles.linkText}> Suscríbete ahora.</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.caption}>
                Esta página está protegida por Google reCAPTCHA para comprobar que no eres un robot.
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1923',
  },
  flex: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(15, 25, 35, 0.7)', // Overlay más oscuro para legibilidad sobre el collage
  },
  header: {
    marginTop: 40,
    marginBottom: 40,
    alignItems: 'center',
  },
  logoText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ff4655',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  authContainer: {
    flex: 1,
    justifyContent: 'center',
    paddingTop: 0,
  },
  loginCard: {
    backgroundColor: 'rgba(236, 232, 225, 0.05)',
    padding: 30,
    borderRadius: 2,
    width: '100%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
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
    borderRadius: 0,
    marginBottom: 20,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  inputFocused: {
    borderColor: '#ff4655',
  },
  button: {
    backgroundColor: '#ff4655',
    padding: 20,
    borderRadius: 0,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: {
    color: '#ece8e1',
    fontSize: 14,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  footerLinks: {
    flexDirection: 'row',
    marginTop: 40,
    justifyContent: 'center',
  },
  footerText: {
    color: '#768079',
    fontSize: 14,
  },
  linkText: {
    color: '#ff4655',
    fontSize: 14,
    fontWeight: 'bold',
  },
  caption: {
    color: '#4a514d',
    fontSize: 12,
    marginTop: 30,
    lineHeight: 18,
    textAlign: 'center',
  },
});

