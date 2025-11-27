import { useAuth } from '@/app/contexts/AuthContext';

export const useAuthenticatedFetch = () => {
  const { authenticatedFetch } = useAuth();
  
  return authenticatedFetch;
};

// Hook pour faire des requêtes GET authentifiées
export const useAuthenticatedGet = () => {
  const authenticatedFetch = useAuthenticatedFetch();
  
  return async (url: string) => {
    const response = await authenticatedFetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  };
};

// Hook pour faire des requêtes POST authentifiées
export const useAuthenticatedPost = () => {
  const authenticatedFetch = useAuthenticatedFetch();
  
  return async (url: string, data: any) => {
    const response = await authenticatedFetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    return response.json();
  };
};
