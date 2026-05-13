/**
 * Company Context
 * Manages company_id and user session across the app
 */

import { createContext, useState, useContext } from 'react';

const CompanyContext = createContext();

export function CompanyProvider({ children }) {
  // In production, get this from login/auth
  const [companyId] = useState(() => {
    return sessionStorage.getItem('company_id') || 
           import.meta.env.VITE_DEFAULT_COMPANY_ID || 1;
  });

  const [user] = useState(() => {
    const stored = sessionStorage.getItem('user');
    return stored ? JSON.parse(stored) : null;
  });

  return (
    <CompanyContext.Provider value={{ companyId, user }}>
      {children}
    </CompanyContext.Provider>
  );
}

export function useCompany() {
  const context = useContext(CompanyContext);
  if (!context) {
    throw new Error('useCompany must be used within CompanyProvider');
  }
  return context;
}
