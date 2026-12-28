import { useEffect } from 'react';
import { AuthProvider } from '@/app/AuthContext';
import type { AuthSession } from '@/app/authContextStore';
import { NavigationProvider } from '@/app/NavigationContext';
import {
  ROUTE_DEFINITIONS,
  matchProgramEditPath,
  resolveRoute,
} from '@/app/routes';
import { useAuth } from '@/app/useAuth';
import { useNavigation } from '@/app/useNavigation';
import { AppShell } from '@/components/layout/AppShell';
import { ActivityLogPage } from '@/pages/ActivityLogPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { ExerciseLibraryPage } from '@/pages/ExerciseLibraryPage';
import { LoginPage } from '@/pages/LoginPage';
import { PlaceholderPage } from '@/pages/PlaceholderPage';
import { ProgramFormPage } from '@/pages/ProgramFormPage';
import { ProgramsPage } from '@/pages/ProgramsPage';
import { RegisterPage } from '@/pages/RegisterPage';

export interface AppProps {
  initialPath?: string;
  initialSession?: AuthSession | null;
}

function isPublicAuthPath(pathname: string): boolean {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  return normalized === '/login' || normalized === '/register';
}

function ActivePageView() {
  const { currentPath, navigate } = useNavigation();
  const { isAuthenticated } = useAuth();
  const isAuthRoute = isPublicAuthPath(currentPath);

  useEffect(() => {
    if (!isAuthenticated && !isAuthRoute) {
      navigate('/login');
    } else if (isAuthenticated && isAuthRoute) {
      navigate('/');
    }
  }, [isAuthenticated, isAuthRoute, navigate]);

  if (!isAuthenticated) {
    if (currentPath.replace(/\/+$/, '') === '/register') {
      return <RegisterPage />;
    }
    return <LoginPage />;
  }

  const route = isAuthRoute
    ? ROUTE_DEFINITIONS['/']
    : resolveRoute(currentPath);
  const editProgramId = isAuthRoute ? null : matchProgramEditPath(currentPath);

  let pageContent = <PlaceholderPage route={route} />;
  if (editProgramId) {
    pageContent = <ProgramFormPage mode="edit" programId={editProgramId} />;
  } else if (route.path === '/exercises') {
    pageContent = <ExerciseLibraryPage />;
  } else if (route.path === '/programs') {
    pageContent = <ProgramsPage />;
  } else if (route.path === '/programs/new') {
    pageContent = <ProgramFormPage mode="create" />;
  } else if (route.path === '/calendar') {
    pageContent = <CalendarPage />;
  } else if (route.path === '/activities/new') {
    pageContent = <ActivityLogPage />;
  }

  return <AppShell>{pageContent}</AppShell>;
}

export function App({ initialPath, initialSession = null }: AppProps) {
  return (
    <NavigationProvider initialPath={initialPath}>
      <AuthProvider initialSession={initialSession}>
        <ActivePageView />
      </AuthProvider>
    </NavigationProvider>
  );
}

export default App;
