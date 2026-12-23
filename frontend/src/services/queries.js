import { useQuery } from '@tanstack/react-query';
import { adoptionService } from './api/adoption.service';
import { monitoringService } from './api/monitoring.service';
import { treeService } from './api/tree.service';

export const useTreesQuery = (params = {}) => useQuery({
  queryKey: ['trees', params],
  queryFn: () => treeService.listTrees(params),
});

export const useAdoptionsQuery = () => useQuery({
  queryKey: ['adoptions'],
  queryFn: () => adoptionService.getAdoptions(),
});

export const useTreeMonitoringQuery = (treeId, options = {}) => useQuery({
  queryKey: ['tree-monitoring', treeId, options],
  queryFn: () => monitoringService.getTreeHistoricalMonitoring(treeId, options),
  enabled: Boolean(treeId),
});
