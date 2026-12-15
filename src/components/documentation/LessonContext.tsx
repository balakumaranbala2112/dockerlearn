import * as React from 'react';
import { createContext, useContext } from 'react';

const LessonContext = createContext<string | undefined>(undefined);

interface LessonProviderProps {
  lessonId: string;
  children: React.ReactNode;
}

export function LessonProvider({ lessonId, children }: LessonProviderProps) {
  return <LessonContext.Provider value={lessonId}>{children}</LessonContext.Provider>;
}

export function useCurrentLessonId(): string | undefined {
  return useContext(LessonContext);
}
