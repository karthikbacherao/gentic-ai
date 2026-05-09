//loggly context
import { createContext, useContext } from 'react';

const LogglyContext = createContext();

export const useLoggly = () => useContext(LogglyContext);

export const Provider = LogglyContext.Provider;
