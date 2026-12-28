import { NavigationProvider } from '@/app/NavigationContext';
import { resolveRoute } from '@/app/routes';
import { useNavigation } from '@/app/useNavigation';
import { AppShell } from '@/components/layout/AppShell';
import { PlaceholderPage } from '@/pages/PlaceholderPage';

export interface AppProps {
  initialPath?: string;
}

function ActivePageView() {
  const { currentPath } = useNavigation();
  const route = resolveRoute(currentPath);
  return <PlaceholderPage route={route} />;
}

export function App({ initialPath }: AppProps) {
  return (
    <NavigationProvider initialPath={initialPath}>
      <AppShell>
        <ActivePageView />
      </AppShell>
    </NavigationProvider>
  );
}

export default App;
