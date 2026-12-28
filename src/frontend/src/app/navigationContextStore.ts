import { createContext } from 'react';
import type { AppRoutePath } from './routes';

export interface NavigationContextValue {
  currentPath: string;
  navigate: (to: AppRoutePath | string) => void;
}

export const NavigationContext = createContext<NavigationContextValue | null>(
  null,
);
