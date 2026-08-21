import { mockUsers } from '@/mock';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

class AuthService {
  constructor() {
    this.users = [...mockUsers];
    this.currentUser = this.users[0]; // Default to Adopter
  }

  async getCurrentUser() {
    await delay();
    return { ...this.currentUser };
  }

  async switchPersona(role) {
    await delay(150);
    const user = this.users.find((u) => u.role === role);
    if (!user) {
      throw new Error(`Persona for role ${role} not found`);
    }
    this.currentUser = { ...user };
    return { ...this.currentUser };
  }

  async getAllPersonas() {
    await delay();
    return [...this.users];
  }
}

export const authService = new AuthService();
