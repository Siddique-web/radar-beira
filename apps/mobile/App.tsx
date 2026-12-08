import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useConnection } from './src/offline';
import Home from './src/screens/Home';
import Report from './src/screens/Report';
import Track from './src/screens/Track';
import { useLive } from './src/useLive';

type Screen = { name: 'home' } | { name: 'report' } | { name: 'track'; protocol?: string };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const { items, live, reload } = useLive();
  const { online, pending, refresh } = useConnection((sent) => {
    Alert.alert('Ocorrências enviadas', `Protocolo(s): ${sent.join(', ')}`);
    void reload();
  });

  return (
    <SafeAreaProvider>
      <StatusBar style={screen.name === 'home' ? 'dark' : 'light'} />
      <View style={{ flex: 1 }}>
        {screen.name === 'home' && <Home items={items} online={online} live={live} pending={pending} onReport={() => setScreen({ name: 'report' })} onTrack={(protocol) => setScreen({ name: 'track', protocol })} />}
        {screen.name === 'report' && <Report online={online} onClose={() => setScreen({ name: 'home' })} onQueued={() => void refresh()}
          onDone={(protocol) => { void reload(); Alert.alert('Ocorrência registada', `Protocolo: ${protocol}`); setScreen({ name: 'track', protocol }); }} />}
        {screen.name === 'track' && <Track items={items} initial={screen.protocol} onClose={() => setScreen({ name: 'home' })} />}
      </View>
    </SafeAreaProvider>
  );
}
