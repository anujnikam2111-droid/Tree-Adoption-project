export const TREE_UPDATE_STORAGE_KEY = 'greenroots_tree_growth_updates';

export const loadTreeGrowthUpdates = () => {
  if (typeof window === 'undefined') return [];

  try {
    const rawValue = window.localStorage.getItem(TREE_UPDATE_STORAGE_KEY);
    return rawValue ? JSON.parse(rawValue) : [];
  } catch (error) {
    console.error('Failed to load tree growth updates from localStorage:', error);
    return [];
  }
};

export const saveTreeGrowthUpdates = (updates) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TREE_UPDATE_STORAGE_KEY, JSON.stringify(updates));
};

export const addTreeGrowthUpdate = (treeId, updateData) => {
  const existing = loadTreeGrowthUpdates();
  const record = {
    id: `update-${treeId}-${Date.now()}`,
    treeId,
    createdAt: new Date().toISOString(),
    date: updateData.date,
    height: Number(updateData.height),
    dbh: Number(updateData.dbh),
    healthStatus: updateData.healthStatus,
    notes: updateData.notes,
    photo: updateData.photo || '',
  };

  const next = [record, ...existing].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  saveTreeGrowthUpdates(next);
  return record;
};

export const getTreeGrowthUpdatesByTreeId = (treeId) => {
  return loadTreeGrowthUpdates()
    .filter((entry) => entry.treeId === treeId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
};
