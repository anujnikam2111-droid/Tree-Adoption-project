const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

const mockAudits = [
  {
    id: 'AUD-2024-SD-01',
    projectId: 'proj-sundarbans',
    auditDate: '2024-05-18',
    auditorId: 'usr-auditor-01',
    auditorName: 'Dr. Evelyn Vance',
    methodology: 'VM0042 / IPCC Tier 2 Mangrove Allometric Model',
    sampledTreesCount: 450,
    measuredBiomassTonnes: 184.2,
    calculatedTCO2e: 338.9,
    status: 'passed',
    auditSummary: 'Canopy density verified via Sentinel-2 satellite imagery and ground LiDAR sample measurements.',
    verificationHash: '0x8f2a991b34c7e8499210c4f828a113948e718b5b',
  },
];

class MRVService {
  constructor() {
    this.audits = [...mockAudits];
  }

  async getAuditRecords() {
    await delay();
    return [...this.audits];
  }

  async getAuditById(id) {
    await delay();
    return this.audits.find((a) => a.id === id) || null;
  }

  async submitAudit(record) {
    await delay(500);
    const newAudit = {
      ...record,
      id: `AUD-${Date.now()}`,
      verificationHash: `0x${Math.random().toString(16).substring(2)}${Math.random().toString(16).substring(2)}`,
    };
    this.audits.unshift(newAudit);
    return newAudit;
  }
}

export const mrvService = new MRVService();
