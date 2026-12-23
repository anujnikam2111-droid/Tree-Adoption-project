import { AlertTriangle, Ban, LockKeyhole, RefreshCw, WifiOff } from 'lucide-react';
import { EmptyState } from './EmptyState';

export const getDataErrorState = (error, resource = 'data') => {
  if (error?.isUnauthorized || error?.status === 401) {
    return { icon: LockKeyhole, title: 'Sign in required', description: `Sign in to view ${resource}.` };
  }
  if (error?.isForbidden || error?.status === 403) {
    return { icon: Ban, title: 'Access restricted', description: `You do not have permission to view ${resource}.` };
  }
  if (!error?.status || error?.code === 'NETWORK_ERROR') {
    return { icon: WifiOff, title: 'Unable to connect', description: `Unable to load ${resource}. Try again.` };
  }
  return { icon: AlertTriangle, title: `${resource[0].toUpperCase()}${resource.slice(1)} unavailable`, description: `Unable to load ${resource}. Try again.` };
};

export const DataErrorState = ({ error, resource = 'data', onRetry }) => {
  const state = getDataErrorState(error, resource);
  return (
    <EmptyState
      icon={state.icon}
      title={state.title}
      description={state.description}
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
    />
  );
};

export const DataEmptyState = ({ title, description, onRetry }) => (
  <EmptyState
    icon={RefreshCw}
    title={title}
    description={description}
    actionLabel={onRetry ? 'Refresh' : undefined}
    onAction={onRetry}
  />
);
