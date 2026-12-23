export const TREE_UPDATE_STORAGE_KEY = 'greenroots_tree_growth_updates';

export const loadTreeGrowthUpdates = () => {
  if (typeof window === 'undefined') return [];

  try {
    const rawValue = window.localStorage.getItem(TREE_UPDATE_STORAGE_KEY);
    return rawValue ? JSON.parse(rawValue) : [];
  } catch (error) {
    window.localStorage.removeItem(TREE_UPDATE_STORAGE_KEY);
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

export const updateTreeGrowthUpdate = (updateId, updateData) => {
  const existing = loadTreeGrowthUpdates();
  const updateIndex = existing.findIndex((entry) => entry.id === updateId);

  if (updateIndex === -1) return null;

  const updatedRecord = {
    ...existing[updateIndex],
    date: updateData.date,
    height: Number(updateData.height),
    dbh: Number(updateData.dbh),
    healthStatus: updateData.healthStatus,
    notes: updateData.notes,
    photo: updateData.photo || '',
    updatedAt: new Date().toISOString(),
  };

  existing[updateIndex] = updatedRecord;
  saveTreeGrowthUpdates(existing.sort((a, b) => new Date(b.date) - new Date(a.date)));
  return updatedRecord;
};

export const deleteTreeGrowthUpdate = (updateId) => {
  const existing = loadTreeGrowthUpdates();
  const next = existing.filter((entry) => entry.id !== updateId);

  if (next.length === existing.length) return false;

  saveTreeGrowthUpdates(next);
  return true;
};

export const getTreeGrowthUpdatesByTreeId = (treeId) => {
  return loadTreeGrowthUpdates()
    .filter((entry) => entry.treeId === treeId)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
};
