import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { NavigationContext } from './navigationContextStore';

interface NavigationProviderProps {
  initialPath?: string;
  children: ReactNode;
}

export function NavigationProvider({
  initialPath,
  children,
}: NavigationProviderProps) {
  const [currentPath, setCurrentPath] = useState<string>(() => {
    if (initialPath) {
      return initialPath;
    }
    return `${window.location.pathname || '/'}${window.location.search || ''}`;
  });

  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(
        `${window.location.pathname || '/'}${window.location.search || ''}`,
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((to: string) => {
    setCurrentPath(to);
    const currentFull = `${window.location.pathname}${window.location.search}`;
    if (currentFull !== to) {
      window.history.pushState({}, '', to);
    }
  }, []);

  const value = useMemo(
    () => ({ currentPath, navigate }),
    [currentPath, navigate],
  );

  return (
    <NavigationContext.Provider value={value}>
      {children}
    </NavigationContext.Provider>
  );
}
