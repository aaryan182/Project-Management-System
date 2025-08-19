import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

interface OrganizationContextType {
  currentOrganization: Organization | null;
  setCurrentOrganization: (org: Organization | null) => void;
  orgSlug: string | null;
  setOrgSlug: (slug: string | null) => void;
}

const OrganizationContext = createContext<OrganizationContextType | undefined>(undefined);

interface OrganizationProviderProps {
  children: ReactNode;
}

export const OrganizationProvider: React.FC<OrganizationProviderProps> = ({ children }) => {
  const [currentOrganization, setCurrentOrganization] = useState<Organization | null>(null);
  const [orgSlug, setOrgSlug] = useState<string | null>(
    // Initialize from localStorage or URL if available
    localStorage.getItem('org-slug') || null
  );

  // Sync slug changes to localStorage
  const handleSetOrgSlug = (slug: string | null) => {
    setOrgSlug(slug);
    if (slug) {
      localStorage.setItem('org-slug', slug);
    } else {
      localStorage.removeItem('org-slug');
    }
  };

  const value: OrganizationContextType = {
    currentOrganization,
    setCurrentOrganization,
    orgSlug,
    setOrgSlug: handleSetOrgSlug,
  };

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
};

// Custom hook to use the organization context
export const useOrganization = (): OrganizationContextType => {
  const context = useContext(OrganizationContext);
  if (context === undefined) {
    throw new Error('useOrganization must be used within an OrganizationProvider');
  }
  return context;
};

// Selector hook for just the slug (useful for Apollo Client headers)
export const useOrgSlug = (): string | null => {
  const { orgSlug } = useOrganization();
  return orgSlug;
};

// Hook to check if organization context is ready
export const useIsOrgReady = (): boolean => {
  const { orgSlug } = useOrganization();
  return Boolean(orgSlug);
};
