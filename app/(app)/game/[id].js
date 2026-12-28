import React from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useGameDetail } from '../../../src/hooks/useGameDetail';

const Meta = ({ label, value }) => (
  <Text style={styles.meta}>
    <Text style={styles.metaLabel}>{label}: </Text>
    {value}
  </Text>
);

export default function GameScreen() {
  const { id } = useLocalSearchParams();
  const { game, loading, error } = useGameDetail(id);

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#E50914" />
      </View>
    );
  }

  if (error || !game) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.text}>{error || 'Juego no encontrado'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Image source={{ uri: game.thumbnail }} style={styles.cover} />
      <Text style={styles.title}>{game.title}</Text>

      <TouchableOpacity style={styles.playButton} onPress={() => Linking.openURL(game.game_url)}>
        <Text style={styles.playButtonText}>▶ Jugar ahora</Text>
      </TouchableOpacity>

      <Meta label="Género" value={game.genre} />
      <Meta label="Plataforma" value={game.platform} />
      <Meta label="Editor" value={game.publisher} />
      <Meta label="Desarrollador" value={game.developer} />
      <Meta label="Lanzamiento" value={game.release_date} />

      <Text style={[styles.text, styles.description]}>{game.description}</Text>

      {game.screenshots?.map((screenshot) => (
        <Image key={screenshot.id} source={{ uri: screenshot.image }} style={styles.screenshot} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#141414' },
  centered: { justifyContent: 'center', alignItems: 'center', padding: 20 },
  content: { padding: 20, paddingBottom: 50 },
  cover: { width: '100%', aspectRatio: 16 / 9, borderRadius: 4 },
  title: { color: 'white', fontSize: 28, fontWeight: 'bold', marginVertical: 15 },
  playButton: {
    backgroundColor: 'white',
    paddingVertical: 12,
    borderRadius: 4,
    alignItems: 'center',
    marginBottom: 20,
  },
  playButtonText: { color: 'black', fontWeight: 'bold', fontSize: 16 },
  meta: { color: 'white', fontSize: 14, marginBottom: 6 },
  metaLabel: { color: '#8c8c8c' },
  text: { color: '#ddd', fontSize: 15, lineHeight: 22 },
  description: { marginVertical: 15 },
  screenshot: { width: '100%', aspectRatio: 16 / 9, borderRadius: 4, marginBottom: 12 },
});
