import { mockCarbonCredits } from '@/mock';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

class CarbonCreditService {
  constructor() {
    this.credits = [...mockCarbonCredits];
  }

  async getCredits() {
    await delay();
    return [...this.credits];
  }

  async getCreditsByOwner(ownerId) {
    await delay();
    return this.credits.filter((c) => c.ownerId === ownerId);
  }

  async retireCredits(creditId, beneficiary, reason) {
    await delay(500);
    const credit = this.credits.find((c) => c.id === creditId);
    if (!credit) {
      throw new Error(`Credit ${creditId} not found`);
    }
    credit.status = 'retired';
    credit.retiredDate = new Date().toISOString().split('T')[0];
    credit.retirementBeneficiary = beneficiary;
    credit.retirementReason = reason;
    credit.certificateId = `RET-CERT-${Date.now().toString().slice(-6)}`;
    return credit;
  }

  async mintCredits(params) {
    await delay(500);
    const newCredit = {
      id: `cc-${Date.now()}`,
      serialNumber: `GR-VCS-${params.vintageYear}-IN-${Math.floor(10000 + Math.random() * 90000)}`,
      projectId: params.projectId,
      projectName: 'GreenRoots Project Site',
      vintageYear: params.vintageYear,
      tonnesCO2e: params.tonnesCO2e,
      status: 'active',
      mrvAuditId: `AUD-${Date.now().toString().slice(-4)}`,
      mintedDate: new Date().toISOString().split('T')[0],
      ownerId: params.ownerId,
      ownerName: params.ownerName,
    };
    this.credits.unshift(newCredit);
    return newCredit;
  }
}

export const carbonCreditService = new CarbonCreditService();
