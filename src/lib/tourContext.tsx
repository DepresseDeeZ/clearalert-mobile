import React, { createContext, useCallback, useContext, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface TourRegistryContextValue {
  registerRef: (id: string, node: any) => void;
  measureTarget: (id: string) => Promise<TourRect | null>;
}

const TourRegistryContext = createContext<TourRegistryContextValue | null>(null);

export const TourTargetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const refs = useRef<Map<string, any>>(new Map());

  const registerRef = useCallback((id: string, node: any) => {
    if (node) refs.current.set(id, node);
    else refs.current.delete(id);
  }, []);

  const measureTarget = useCallback((id: string): Promise<TourRect | null> => {
    return new Promise((resolve) => {
      const node = refs.current.get(id);
      if (!node || typeof node.measureInWindow !== 'function') {
        resolve(null);
        return;
      }
      try {
        node.measureInWindow((x: number, y: number, width: number, height: number) => {
          if (
            typeof x === 'number' &&
            typeof y === 'number' &&
            width > 4 &&
            height > 4
          ) {
            resolve({ x, y, width, height });
          } else {
            resolve(null);
          }
        });
      } catch {
        resolve(null);
      }
    });
  }, []);

  return (
    <TourRegistryContext.Provider value={{ registerRef, measureTarget }}>
      {children}
    </TourRegistryContext.Provider>
  );
};

export function useTourRegistry() {
  return useContext(TourRegistryContext);
}

interface TourTargetProps {
  id: string;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export const TourTarget: React.FC<TourTargetProps> = ({ id, style, children }) => {
  const ctx = useTourRegistry();
  return (
    <View
      collapsable={false}
      style={style}
      ref={(node) => {
        ctx?.registerRef(id, node);
      }}
    >
      {children}
    </View>
  );
};
