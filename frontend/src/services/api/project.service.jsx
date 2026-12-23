import { mockProjects } from '@/mock';

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

class ProjectService {
  constructor() {
    this.projects = [...mockProjects];
  }

  async getProjects() {
    await delay();
    return [...this.projects];
  }

  async getProjectById(id) {
    await delay();
    return this.projects.find((p) => p.id === id || p.slug === id) || null;
  }

  async createProject(project) {
    await delay(400);
    const newProject = {
      ...project,
      id: `proj-${Date.now()}`,
    };
    this.projects.push(newProject);
    return newProject;
  }
}

export const projectService = new ProjectService();
