import React, { createContext, useContext, useEffect, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

const FocusLockContext = createContext(null);

export function FocusLockProvider({ children }) {
  const [isFocusLocked, setIsFocusLocked] = useState(false);

  useEffect(() => {
    if (!isFocusLocked) {
      return undefined;
    }

    activateKeepAwakeAsync('focus-lock').catch(() => {});

    const backSub = BackHandler.addEventListener('hardwareBackPress', () => true);

    let beforeUnloadHandler = null;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      beforeUnloadHandler = (event) => {
        event.preventDefault();
        event.returnValue = '';
      };
      window.addEventListener('beforeunload', beforeUnloadHandler);
    }

    return () => {
      backSub.remove();
      deactivateKeepAwake('focus-lock').catch(() => {});
      if (Platform.OS === 'web' && typeof window !== 'undefined' && beforeUnloadHandler) {
        window.removeEventListener('beforeunload', beforeUnloadHandler);
      }
    };
  }, [isFocusLocked]);

  function startFocusLock() {
    setIsFocusLocked(true);
  }

  function stopFocusLock() {
    setIsFocusLocked(false);
  }

  return (
    <FocusLockContext.Provider value={{ isFocusLocked, startFocusLock, stopFocusLock }}>
      {children}
    </FocusLockContext.Provider>
  );
}

export function useFocusLock() {
  const ctx = useContext(FocusLockContext);
  if (!ctx) {
    return {
      isFocusLocked: false,
      startFocusLock: () => {},
      stopFocusLock: () => {},
    };
  }
  return ctx;
}
