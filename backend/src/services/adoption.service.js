import crypto from 'node:crypto';
import { getFirestore } from '../database/firestore.js';
import { AppError } from '../utils/AppError.js';
import { isValidFirestoreId } from '../utils/firestoreId.js';

const ADOPTIONS = 'adoptions';
const TREES = 'trees';

const normalize = (snapshot) => (
  snapshot.exists ? { ...snapshot.data(), _id: snapshot.id, id: snapshot.id } : null
);

const findTree = async (identifier) => {
  const trees = getFirestore().collection(TREES);
  if (isValidFirestoreId(identifier)) {
    const direct = await trees.doc(identifier).get();
    if (direct.exists) return direct;
  }
  const byCode = await trees.where('treeCode', '==', identifier).limit(1).get();
  return byCode.empty ? null : byCode.docs[0];
};

const adoptionView = (adoption, tree) => ({
  ...adoption,
  id: adoption.id || adoption._id,
  adopterId: adoption.adopterId,
  treeId: adoption.treeId,
  tree,
});

const certificateTreeView = (tree) => (tree ? {
  id: tree.id || tree._id,
  treeCode: tree.treeCode || tree.id || tree._id,
  speciesId: tree.speciesId || null,
  speciesName: tree.speciesName || null,
  plantationDate: tree.plantationDate || tree.plantedDate || null,
  location: tree.location || null,
  projectName: tree.projectName || null,
} : null);

export class AdoptionService {
  async create(treeIdentifier, adopterId, { dedication } = {}) {
    if (!adopterId || typeof adopterId !== 'string') {
      throw new AppError('The adopter account is invalid.', 400, 'ADOPTER_INVALID');
    }

    const treeSnapshot = await findTree(treeIdentifier);
    if (!treeSnapshot) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');

    const database = getFirestore();
    const treeReference = database.collection(TREES).doc(treeSnapshot.id);
    const adoptionReference = database.collection(ADOPTIONS).doc();
    const now = new Date().toISOString();

    await database.runTransaction(async (transaction) => {
      const currentTreeSnapshot = await transaction.get(treeReference);
      const currentTree = normalize(currentTreeSnapshot);
      if (!currentTree) throw new AppError('Tree not found.', 404, 'TREE_NOT_FOUND');
      if (
        currentTree.adoptionStatus !== 'AVAILABLE'
        || ['REMOVED', 'INACTIVE'].includes(currentTree.status)
      ) {
        throw new AppError('This tree is no longer available for adoption.', 409, 'TREE_NOT_AVAILABLE');
      }

      const existing = await transaction.get(database.collection(ADOPTIONS)
        .where('treeId', '==', treeReference.id)
        .where('status', '==', 'ACTIVE')
        .limit(1));
      if (!existing.empty) {
        throw new AppError('This tree has already been adopted.', 409, 'ADOPTION_CONFLICT');
      }

      transaction.update(treeReference, { adoptionStatus: 'ADOPTED', updatedAt: now });
      transaction.set(adoptionReference, {
        adopterId,
        treeId: treeReference.id,
        status: 'ACTIVE',
        adoptedAt: now,
        certificateId: `GR-${crypto.randomUUID()}`,
        ...(dedication?.trim() ? { dedication: dedication.trim() } : {}),
        createdAt: now,
        updatedAt: now,
      });
    });

    const adoption = normalize(await adoptionReference.get());
    return adoptionView(adoption, normalize(await treeReference.get()));
  }

  async listForAdopter(adopterId) {
    const snapshot = await getFirestore().collection(ADOPTIONS)
      .where('adopterId', '==', adopterId)
      .where('status', '==', 'ACTIVE')
      .get();
    const adoptions = snapshot.docs
      .map(normalize)
      .sort((left, right) => String(right.adoptedAt).localeCompare(String(left.adoptedAt)));
    return Promise.all(adoptions.map(async (adoption) => {
      const tree = normalize(await getFirestore().collection(TREES).doc(adoption.treeId).get());
      return adoptionView(adoption, tree);
    }));
  }

  async getForAdopter(identifier, adopterId) {
    let adoption = isValidFirestoreId(identifier)
      ? normalize(await getFirestore().collection(ADOPTIONS).doc(identifier).get())
      : null;
    if (!adoption) {
      const byCertificate = await getFirestore().collection(ADOPTIONS)
        .where('certificateId', '==', identifier)
        .limit(1)
        .get();
      adoption = byCertificate.empty ? null : normalize(byCertificate.docs[0]);
    }
    if (!adoption || adoption.adopterId !== adopterId) {
      throw new AppError('Adoption not found.', 404, 'ADOPTION_NOT_FOUND');
    }
    const tree = normalize(await getFirestore().collection(TREES).doc(adoption.treeId).get());
    return adoptionView(adoption, tree);
  }

  async getCertificate(certificateId) {
    if (!certificateId || certificateId.length > 200) {
      throw new AppError('Certificate not found.', 404, 'CERTIFICATE_NOT_FOUND');
    }
    const snapshot = await getFirestore().collection(ADOPTIONS)
      .where('certificateId', '==', certificateId)
      .limit(1)
      .get();
    if (snapshot.empty) {
      throw new AppError('Certificate not found.', 404, 'CERTIFICATE_NOT_FOUND');
    }

    const adoption = normalize(snapshot.docs[0]);
    const tree = normalize(await getFirestore().collection(TREES).doc(adoption.treeId).get());
    return {
      certificateId: adoption.certificateId,
      status: adoption.status,
      adoptedAt: adoption.adoptedAt || adoption.createdAt,
      createdAt: adoption.createdAt,
      dedication: adoption.dedication || null,
      tree: certificateTreeView(tree),
    };
  }
}

export const adoptionService = new AdoptionService();
