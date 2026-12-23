import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { ToastProvider } from '@/components/ui/Toast';
import { AppRoutes } from '@/routes/AppRoutes';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30000, retry: (failureCount, error) => error?.isUnauthorized || error?.isForbidden ? false : failureCount < 2 },
    mutations: { retry: false },
  },
});

const AuthenticationRecovery = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  useEffect(() => {
    const handleAuthRequired = () => {
      queryClient.clear();
      const isAdminArea = location.pathname.startsWith('/admin') && location.pathname !== '/admin/login';
      navigate(isAdminArea ? '/admin/login' : '/login', {
        replace: true,
        state: { reason: 'session-expired' },
      });
    };
    window.addEventListener('greenroots:auth-required', handleAuthRequired);
    return () => window.removeEventListener('greenroots:auth-required', handleAuthRequired);
  }, [navigate, queryClient, location.pathname]);
  return null;
};

export const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthenticationRecovery />
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
