export const ADOPTION_STORAGE_KEY = 'greenroots_prototype_adoptions';

export const loadPrototypeAdoptions = () => {
  if (typeof window === 'undefined') return [];

  try {
    const rawValue = window.localStorage.getItem(ADOPTION_STORAGE_KEY);
    return rawValue ? JSON.parse(rawValue) : [];
  } catch (error) {
    window.localStorage.removeItem(ADOPTION_STORAGE_KEY);
    return [];
  }
};

export const savePrototypeAdoptions = (adoptions) => {
  if (typeof window === 'undefined') return;

  window.localStorage.setItem(ADOPTION_STORAGE_KEY, JSON.stringify(adoptions));
};

export const addPrototypeAdoption = (tree, species, dedication = '') => {
  const existing = loadPrototypeAdoptions();
  const existingEntry = existing.find((entry) => entry.treeId === tree.id);

  if (existingEntry) {
    throw new Error('This tree has already been adopted in this browser.');
  }

  const certificateId = `PROTO-${tree.id}-${Date.now().toString().slice(-6)}`;
  const adoptionRecord = {
    id: certificateId,
    treeId: tree.id,
    speciesId: tree.speciesId,
    projectId: tree.projectId,
    certificateId,
    createdAt: new Date().toISOString(),
    speciesName: species?.commonName || tree.speciesName,
    scientificName: species?.scientificName || tree.speciesName,
    projectName: tree.projectName,
    location: tree.location,
    adoptionStatus: 'adopted',
    prototype: true,
    notes: dedication.trim() || 'Prototype/demo adoption. No payment processing or real carbon credit issuance has occurred.',
  };

  const nextAdoptions = [...existing, adoptionRecord];
  savePrototypeAdoptions(nextAdoptions);

  return adoptionRecord;
};

export const getPrototypeAdoptionByTreeId = (treeId) => {
  return loadPrototypeAdoptions().find((entry) => entry.treeId === treeId) || null;
};

export const getPrototypeAdoptionByCertificateId = (certificateId) => {
  return loadPrototypeAdoptions().find((entry) => entry.certificateId === certificateId) || null;
};
