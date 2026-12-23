import { apiRequest } from './apiClient';

class AdoptionService {
  async getAdoptions() {
    const response = await apiRequest('/adoptions');
    return response.data || [];
  }

  async getAdoptedTreesForUser() {
    const adoptions = await this.getAdoptions();
    return adoptions.map((adoption) => {
      const tree = adoption.tree || {};
      return {
        ...tree,
        id: tree.id || tree._id || tree.treeCode || adoption.treeId,
        adoptionRecord: adoption,
      };
    });
  }

  async adopt(tree, species, dedication) {
    if (!tree) throw new Error('A tree is required for adoption.');
    const response = await apiRequest(`/trees/${encodeURIComponent(tree.id)}/adopt`, {
      method: 'POST',
      body: JSON.stringify({ dedication: dedication?.trim() || undefined }),
    });
    return response.data;
  }

  async getAdoption(id) {
    const response = await apiRequest(`/adoptions/${encodeURIComponent(id)}`);
    return response.data;
  }

  async getCertificate(certificateId) {
    const response = await apiRequest(`/adoptions/certificates/${encodeURIComponent(certificateId)}`);
    return response.data;
  }

  async getTotalAdoptedCount() {
    return (await this.getAdoptions()).length;
  }
}

export const adoptionService = new AdoptionService();
