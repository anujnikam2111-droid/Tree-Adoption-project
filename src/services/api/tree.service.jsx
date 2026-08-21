import { mockSpecies, mockTrees } from '@/mock';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

class TreeService {
  constructor() {
    this.trees = [...mockTrees];
    this.species = [...mockSpecies];
  }

  async getSpecies() {
    await delay();
    return [...this.species];
  }

  async getSpeciesById(id) {
    await delay();
    return this.species.find((s) => s.id === id) || null;
  }

  async getTrees() {
    await delay();
    return [...this.trees];
  }

  async getTreeById(id) {
    await delay();
    return this.trees.find((t) => t.id === id) || null;
  }

  async getTreesByAdopter(adopterId) {
    await delay();
    return this.trees.filter((t) => t.adopterId === adopterId);
  }

  async adoptTree(params) {
    await delay(500);
    const sp = this.species.find((s) => s.id === params.speciesId);
    const newTree = {
      id: `GR-NEW-${Date.now().toString().slice(-4)}`,
      speciesId: params.speciesId,
      speciesName: sp?.commonName || 'Adopted Tree',
      projectId: params.projectId,
      projectName: 'GreenRoots Project Site',
      adopterId: params.adopterId,
      adopterName: params.adopterName,
      adoptionDate: new Date().toISOString().split('T')[0],
      plantedDate: new Date().toISOString().split('T')[0],
      status: 'healthy',
      coordinates: [21.95 + (Math.random() - 0.5) * 0.05, 89.18 + (Math.random() - 0.5) * 0.05],
      currentMetrics: {
        heightMeters: 0.8,
        dbhCm: 1.5,
        canopyCoverSqM: 0.5,
        estimatedBiomassKg: 4.2,
        carbonSequesteredKg: 7.7,
        ndviVigorIndex: 0.95,
      },
      telemetryLogs: [],
      qrCodeUrl: `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=GR-NEW`,
      certificateId: `CERT-${Date.now().toString().slice(-6)}`,
    };

    this.trees.unshift(newTree);
    return newTree;
  }

  async addTelemetryLog(treeId, log) {
    await delay(300);
    const newLog = {
      ...log,
      id: `log-${Date.now()}`,
    };
    const tree = this.trees.find((t) => t.id === treeId);
    if (tree) {
      tree.telemetryLogs.unshift(newLog);
      tree.currentMetrics.heightMeters = newLog.heightMeters;
      tree.currentMetrics.dbhCm = newLog.dbhCm;
      tree.currentMetrics.canopyCoverSqM = newLog.canopyCoverSqM;
      tree.currentMetrics.ndviVigorIndex = newLog.ndviScore;
      tree.status = newLog.healthStatus;
    }
    return newLog;
  }
}

export const treeService = new TreeService();
