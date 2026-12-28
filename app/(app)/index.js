import React from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  FlatList,
  StatusBar,
  Linking,
  Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useGames } from '../../src/hooks/useGames';

const MovieRow = ({ title, games, onSelect }) => (
  <View style={styles.rowContainer}>
    <Text style={styles.rowTitle}>{title}</Text>
    <FlatList
      horizontal
      data={games.slice(0, 8)}
      renderItem={({ item }) => (
        <TouchableOpacity style={styles.posterContainer} onPress={() => onSelect(item)}>
          <Image source={{ uri: item.thumbnail }} style={styles.posterImage} />
        </TouchableOpacity>
      )}
      keyExtractor={(item) => item.id.toString()}
      showsHorizontalScrollIndicator={false}
    />
  </View>
);

export default function HomeScreen() {
  const { user, logout } = useAuthStore();
  const { games } = useGames({ platform: 'all', category: '', sort: 'popularity' });
  const router = useRouter();
  const openGame = (game) => router.push(`/game/${game.id}`);
  
  // Dividir juegos en categorías ficticias para el look de Netflix
  const featuredGame = games[0];
  const actionGames = games.slice(5, 15);
  const trendingGames = games.slice(15, 25);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      {/* Header flotante */}
      <View style={styles.header}>
        <Text style={styles.logo}>M</Text>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={logout}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user?.name?.[0]}</Text>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Banner Hero */}
        {featuredGame && (
          <View style={styles.heroContainer}>
            <Image 
              source={{ uri: featuredGame.thumbnail }} 
              style={styles.heroImage} 
              blurRadius={Platform.OS === 'ios' ? 0 : 2}
            />
            <View style={styles.heroOverlay}>
              <Text style={styles.heroTitle}>{featuredGame.title}</Text>
              <Text style={styles.heroCategory}>{featuredGame.genre} • {featuredGame.platform}</Text>
              
              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={styles.playButton}
                  onPress={() => Linking.openURL(featuredGame.game_url)}
                >
                  <Text style={styles.playButtonText}>▶ Reproducir</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.infoButton} onPress={() => openGame(featuredGame)}>
                  <Text style={styles.infoButtonText}>ⓘ Info</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        <View style={styles.content}>
          <MovieRow title="Tendencias ahora" games={trendingGames} onSelect={openGame} />
          <MovieRow title="Juegos de Acción" games={actionGames} onSelect={openGame} />
          <MovieRow title="Los más populares" games={games.slice(30, 40)} onSelect={openGame} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141414', // Gris casi negro de Netflix
  },
  scrollView: {
    flex: 1,
  },
  header: {
    position: 'absolute',
    top: 50,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    zIndex: 10,
    alignItems: 'center',
  },
  logo: {
    fontSize: 42,
    fontWeight: '900',
    color: '#E50914', // "N" roja gigante (logo estilizado)
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 32,
    height: 32,
    backgroundColor: '#007AFF', // Azul perfil
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: 'white',
    fontWeight: 'bold',
  },
  heroContainer: {
    width: '100%',
    height: 480,
  },
  heroImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: '50%',
    backgroundColor: 'rgba(20, 20, 20, 0.4)', // Sombra para el texto (debería ser gradiente)
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 30,
  },
  heroTitle: {
    color: 'white',
    fontSize: 34,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  heroCategory: {
    color: 'white',
    fontSize: 14,
    marginBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  playButton: {
    backgroundColor: 'white',
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 4,
  },
  playButtonText: {
    color: 'black',
    fontWeight: 'bold',
    fontSize: 16,
  },
  infoButton: {
    backgroundColor: 'rgba(100, 100, 100, 0.6)',
    paddingHorizontal: 25,
    paddingVertical: 10,
    borderRadius: 4,
  },
  infoButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  content: {
    paddingTop: 10,
    paddingBottom: 50,
  },
  rowContainer: {
    paddingVertical: 15,
  },
  rowTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginLeft: 20,
    marginBottom: 10,
  },
  posterContainer: {
    marginLeft: 10,
  },
  posterImage: {
    width: 110,
    height: 160,
    borderRadius: 4,
    backgroundColor: '#333',
  }
});
