import { getFirestore } from '../database/firestore.js';
import { AppError } from '../utils/AppError.js';
import { isValidFirestoreId } from '../utils/firestoreId.js';

const COLLECTION = 'treeGrowthUpdates';
const TREES = 'trees';

const normalize = (snapshot) => (
  snapshot.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null
);

const findTree = async (identifier) => {
  const trees = getFirestore().collection(TREES);
  if (isValidFirestoreId(identifier)) {
    const direct = await trees.doc(identifier).get();
    if (direct.exists) return normalize(direct);
  }
  const byCode = await trees.where('treeCode', '==', identifier).limit(1).get();
  return byCode.empty ? null : normalize(byCode.docs[0]);
};

const sortByLatest = (left, right) => (
  String(right.date).localeCompare(String(left.date))
  || String(right.createdAt).localeCompare(String(left.createdAt))
);

const updateView = (record) => ({
  ...record,
  id: record.id || record._id,
});

const findUpdate = async (updateId) => {
  if (!isValidFirestoreId(updateId)) {
    throw new AppError('Growth update not found.', 404, 'GROWTH_UPDATE_NOT_FOUND');
  }
  const record = normalize(await getFirestore().collection(COLLECTION).doc(updateId).get());
  if (!record) throw new AppError('Growth update not found.', 404, 'GROWTH_UPDATE_NOT_FOUND');
  return record;
};

const assertCanManage = (record, user) => {
  if (user.role === 'NGO' || user.role === 'GOVERNMENT' || user.role === 'ADMIN') return;
  if (record.createdBy !== user.id) {
    throw new AppError('You can only modify growth updates you recorded.', 403, 'GROWTH_UPDATE_ACCESS_DENIED');
  }
};

const requireTree = async (treeIdentifier) => {
  const tree = await findTree(treeIdentifier);
  if (!tree) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
  return tree;
};

export class GrowthUpdateService {
  async listForTree(treeIdentifier) {
    const tree = await requireTree(treeIdentifier);
    const snapshot = await getFirestore().collection(COLLECTION)
      .where('treeId', '==', tree.id)
      .get();
    return snapshot.docs.map(normalize).map(updateView).sort(sortByLatest);
  }

  async create(treeIdentifier, user, input) {
    const tree = await requireTree(treeIdentifier);
    const reference = getFirestore().collection(COLLECTION).doc();
    const now = new Date().toISOString();
    const record = {
      treeId: tree.id,
      treeCode: tree.treeCode || tree.id,
      createdBy: user.id,
      createdByRole: user.role,
      date: input.date,
      height: input.height,
      dbh: input.dbh,
      healthStatus: input.healthStatus,
      notes: input.notes,
      photo: input.photo || null,
      createdAt: now,
      updatedAt: now,
    };
    await reference.set(record);
    return updateView({ id: reference.id, ...record });
  }

  async update(treeIdentifier, updateId, user, input) {
    const tree = await requireTree(treeIdentifier);
    const record = await findUpdate(updateId);
    if (record.treeId !== tree.id) {
      throw new AppError('Growth update not found.', 404, 'GROWTH_UPDATE_NOT_FOUND');
    }
    assertCanManage(record, user);

    const updates = {
      ...input,
      ...(Object.prototype.hasOwnProperty.call(input, 'photo') ? { photo: input.photo || null } : {}),
      updatedAt: new Date().toISOString(),
    };
    const reference = getFirestore().collection(COLLECTION).doc(record.id);
    await reference.set(updates, { merge: true });
    return updateView(normalize(await reference.get()));
  }

  async remove(treeIdentifier, updateId, user) {
    const tree = await requireTree(treeIdentifier);
    const record = await findUpdate(updateId);
    if (record.treeId !== tree.id) {
      throw new AppError('Growth update not found.', 404, 'GROWTH_UPDATE_NOT_FOUND');
    }
    assertCanManage(record, user);
    await getFirestore().collection(COLLECTION).doc(record.id).delete();
    return { id: record.id };
  }
}

export const growthUpdateService = new GrowthUpdateService();
