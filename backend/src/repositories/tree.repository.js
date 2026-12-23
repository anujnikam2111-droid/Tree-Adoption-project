import { getFirestore } from '../database/firestore.js';

const COLLECTION = 'trees';
const SCAN_LIMIT = 500;

const FILTER_FIELDS = [
  'organizationId',
  'speciesId',
  'status',
  'adoptionStatus',
  'verificationStatus',
  'activeMonitoringZoneId',
];

const normalize = (snapshot) => {
  if (!snapshot.exists) return null;
  return { ...snapshot.data(), _id: snapshot.id, id: snapshot.id };
};

const toIsoDate = (value) => {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
};

const buildQuery = (filter) => {
  let query = getFirestore().collection(COLLECTION);
  for (const field of FILTER_FIELDS) {
    const value = filter[field];
    if (value !== undefined && value !== null) query = query.where(field, '==', value);
  }
  return query;
};

const matchesSearch = (tree, needle) => (
  String(tree.treeCode || '').toLowerCase().includes(needle)
  || String(tree.speciesName || '').toLowerCase().includes(needle)
);

const sorters = {
  newest: (left, right) => String(right.plantationDate || right.createdAt || '')
    .localeCompare(String(left.plantationDate || left.createdAt || '')),
  oldest: (left, right) => String(left.plantationDate || left.createdAt || '')
    .localeCompare(String(right.plantationDate || right.createdAt || '')),
  species: (left, right) => String(left.speciesName || '').localeCompare(String(right.speciesName || '')),
};

export const paginateTreeRows = (rows, { page = 1, limit = 20, sort = 'newest', search = '' } = {}) => {
  const needle = String(search || '').trim().toLowerCase();
  const currentPage = Math.max(1, Number(page) || 1);
  const pageSize = Math.max(1, Number(limit) || 20);
  const matched = needle ? rows.filter((tree) => matchesSearch(tree, needle)) : [...rows];
  matched.sort(sorters[sort] || sorters.newest);
  return {
    items: matched.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    total: matched.length,
    page: currentPage,
    limit: pageSize,
    pages: Math.ceil(matched.length / pageSize),
    scanLimited: rows.length >= SCAN_LIMIT,
  };
};

export class TreeRepository {
  async list(filter, { page, limit, sort, search }) {
    // Equality-only filters use Firestore's automatic single-field indexes; sorting and
    // pagination happen in memory so listing never depends on a composite index.
    // The scan is bounded because the embedded registry is small.
    const snapshot = await buildQuery(filter).limit(SCAN_LIMIT).get();
    return paginateTreeRows(snapshot.docs.map(normalize), { page, limit, sort, search });
  }

  async findById(id) {
    const collection = getFirestore().collection(COLLECTION);
    const direct = await collection.doc(id).get();
    if (direct.exists) return normalize(direct);
    const byCode = await collection.where('treeCode', '==', id).limit(1).get();
    return byCode.empty ? null : normalize(byCode.docs[0]);
  }

  async create(data) {
    const collection = getFirestore().collection(COLLECTION);
    const duplicate = await collection.where('treeCode', '==', data.treeCode).limit(1).get();
    if (!duplicate.empty) {
      const error = new Error('Tree code already exists.');
      error.code = 'ALREADY_EXISTS';
      throw error;
    }
    const reference = collection.doc();
    const now = new Date().toISOString();
    const plantationDate = toIsoDate(data.plantationDate) || now;
    const status = data.status || 'AVAILABLE';
    const adoptionStatus = data.adoptionStatus || (status === 'ADOPTED' ? 'ADOPTED' : 'AVAILABLE');
    await reference.set({
      ...data,
      status,
      adoptionStatus,
      plantationDate,
      createdAt: now,
      updatedAt: now,
    });
    return normalize(await reference.get());
  }

  async update(id, updates) {
    const current = await this.findById(id);
    if (!current) return null;
    const reference = getFirestore().collection(COLLECTION).doc(current._id);
    const normalized = { ...updates };
    if (normalized.plantationDate !== undefined) {
      normalized.plantationDate = toIsoDate(normalized.plantationDate);
    }
    await reference.set({ ...normalized, updatedAt: new Date().toISOString() }, { merge: true });
    return normalize(await reference.get());
  }

  async hasAdoptionRecords(treeId) {
    const snapshot = await getFirestore().collection('adoptions')
      .where('treeId', '==', treeId)
      .limit(1)
      .get();
    return !snapshot.empty;
  }

  async remove(id) {
    const tree = await this.findById(id);
    if (!tree) return null;
    await getFirestore().collection(COLLECTION).doc(tree._id).delete();
    return tree;
  }
}

export const treeRepository = new TreeRepository();
