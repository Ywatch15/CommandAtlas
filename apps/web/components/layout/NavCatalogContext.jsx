'use client';
import { createContext, useContext } from 'react';

const EMPTY_CATALOG = {
  categories: [],
  totalTopics: 0,
  totalCommands: 0,
};

const NavCatalogContext = createContext(EMPTY_CATALOG);

export function NavCatalogProvider({ catalog, children }) {
  return (
    <NavCatalogContext.Provider value={catalog || EMPTY_CATALOG}>
      {children}
    </NavCatalogContext.Provider>
  );
}

export function useNavCatalog() {
  return useContext(NavCatalogContext);
}
