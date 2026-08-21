import { mockUsers } from '@/mock';

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

class AuthService {
  constructor() {
    const storedUsers = typeof window !== 'undefined' ? localStorage.getItem('greenroots_auth_users') : null;
    try {
      this.users = storedUsers ? JSON.parse(storedUsers) : [...mockUsers];
    } catch (error) {
      this.users = [...mockUsers];
      localStorage.removeItem('greenroots_auth_users');
    }
    const storedUser = typeof window !== 'undefined' ? localStorage.getItem('greenroots_auth_user') : null;
    try {
      this.currentUser = storedUser ? JSON.parse(storedUser) : this.users[0];
    } catch (error) {
      localStorage.removeItem('greenroots_auth_user');
      this.currentUser = this.users[0];
    }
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
    localStorage.setItem('greenroots_auth_user', JSON.stringify(this.currentUser));
    return { ...this.currentUser };
  }

  async getAllPersonas() {
    await delay();
    return [...this.users];
  }

  async login(email, password, rememberMe = false) {
    await delay();
    const user = this.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase());
    if (!user || password.length < 6) {
      throw new Error('Invalid email or password. Try a prototype account or register a new one.');
    }
    this.currentUser = { ...user };
    if (rememberMe) {
      localStorage.setItem('greenroots_auth_user', JSON.stringify(this.currentUser));
    } else {
      localStorage.removeItem('greenroots_auth_user');
    }
    return { ...this.currentUser };
  }

  async register({ name, email, password, role }) {
    await delay();
    if (this.users.some((user) => user.email.toLowerCase() === email.toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }
    const user = {
      id: `usr-demo-${Date.now()}`,
      name,
      email,
      role,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      totalAdoptedTrees: 0,
      totalCarbonOffsetKg: 0,
    };
    this.users.push(user);
    localStorage.setItem('greenroots_auth_users', JSON.stringify(this.users));
    this.currentUser = { ...user };
    localStorage.setItem('greenroots_auth_user', JSON.stringify(this.currentUser));
    return { ...this.currentUser };
  }
}

export const authService = new AuthService();
