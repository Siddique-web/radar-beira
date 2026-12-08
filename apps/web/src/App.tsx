import { APP_NAME } from '@beira/shared';
import { useEffect, useState } from 'react';
import Admin from './pages/Admin';
import Public from './pages/Public';
import { useLive } from './lib';

export default function App() {
  const live = useLive();
  const [hash, setHash] = useState(location.hash);
  const admin = hash.startsWith('#/admin');
  useEffect(() => {
    const f = () => setHash(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    document.title = admin ? `${APP_NAME} — Painel CMB` : `${APP_NAME} — Conselho Municipal da Beira`;
  }, [admin]);
  return admin ? <Admin live={live} /> : <Public live={live} />;
}
