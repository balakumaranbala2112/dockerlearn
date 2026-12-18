import { useEffect } from 'react';
import { AppRouter } from './Router';
import { useAuthStore } from '@/stores/useAuthStore';
import { useProgressSync } from '@/hooks/useProgressSync';

function AuthAndSyncBootstrap() {
  const initialize = useAuthStore((s) => s.initialize);

  useEffect(() => {
    const unsubscribe = initialize();
    return unsubscribe;
  }, [initialize]);

  useProgressSync();
  return null;
}

export function App() {
  return (
    <>
      <AuthAndSyncBootstrap />
      <AppRouter />
    </>
  );
}
export default App;
