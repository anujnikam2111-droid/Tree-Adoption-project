import { getFirestore } from '../database/firestore.js';

const COLLECTION = 'organizations';
const SEARCH_SCAN_LIMIT = 500;
const FILTER_FIELDS = ['type', 'status', 'verificationStatus'];

const normalize = (snapshot) => {
  if (!snapshot.exists) return null;
  return { ...snapshot.data(), _id: snapshot.id, id: snapshot.id };
};

export class OrganizationRepository {
  async list(filter, { page, limit, search }) {
    if (filter._id) {
      const organization = await this.findById(filter._id);
      const items = organization ? [organization] : [];
      return { items, total: items.length, page, limit, pages: items.length ? 1 : 0 };
    }

    let baseQuery = getFirestore().collection(COLLECTION);
    for (const field of FILTER_FIELDS) {
      const value = filter[field];
      if (value !== undefined && value !== null) baseQuery = baseQuery.where(field, '==', value);
    }

    if (search) {
      const needle = search.toLowerCase();
      const snapshot = await baseQuery.limit(SEARCH_SCAN_LIMIT).get();
      const rows = snapshot.docs
        .map(normalize)
        .filter((organization) => String(organization.name || '').toLowerCase().includes(needle));
      rows.sort((left, right) => String(left.name || '').localeCompare(String(right.name || '')));
      return {
        items: rows.slice((page - 1) * limit, page * limit),
        total: rows.length,
        page,
        limit,
        pages: Math.ceil(rows.length / limit),
      };
    }

    const [countSnapshot, snapshot] = await Promise.all([
      baseQuery.count().get(),
      baseQuery.orderBy('name', 'asc').offset((page - 1) * limit).limit(limit).get(),
    ]);
    const total = countSnapshot.data().count;
    return {
      items: snapshot.docs.map(normalize),
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    };
  }

  async findById(id) {
    return normalize(await getFirestore().collection(COLLECTION).doc(id).get());
  }

  async create(data) {
    const collection = getFirestore().collection(COLLECTION);
    const duplicate = await collection.where('slug', '==', data.slug).limit(1).get();
    if (!duplicate.empty) {
      const error = new Error('Organization slug already exists.');
      error.code = 'ALREADY_EXISTS';
      throw error;
    }
    const reference = collection.doc();
    const now = new Date().toISOString();
    await reference.set({ ...data, createdAt: now, updatedAt: now });
    return normalize(await reference.get());
  }

  async update(id, updates) {
    const reference = getFirestore().collection(COLLECTION).doc(id);
    if (!(await reference.get()).exists) return null;
    await reference.set({ ...updates, updatedAt: new Date().toISOString() }, { merge: true });
    return normalize(await reference.get());
  }
}

export const organizationRepository = new OrganizationRepository();
