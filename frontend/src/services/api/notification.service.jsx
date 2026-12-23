const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

const mockNotifications = [
  {
    id: 'notif-001',
    type: 'success',
    title: 'Field verification completed',
    message: 'Mangrove cluster in Sundarbans passed the latest MRV review.',
    time: '2 hours ago',
    read: false,
    category: 'mrv',
  },
  {
    id: 'notif-002',
    type: 'info',
    title: 'Growth milestone reached',
    message: 'Your Banyan tree crossed 5.8m in height this month.',
    time: 'Yesterday',
    read: false,
    category: 'tree',
  },
  {
    id: 'notif-003',
    type: 'warning',
    title: 'Maintenance reminder',
    message: 'Watering and mulch check are due for the Aravalli grove.',
    time: '2 days ago',
    read: true,
    category: 'maintenance',
  },
  {
    id: 'notif-004',
    type: 'success',
    title: 'Certificate issued',
    message: 'Prototype adoption certificate was generated for your Red Mangrove.',
    time: '1 week ago',
    read: true,
    category: 'certificate',
  },
  {
    id: 'notif-005',
    type: 'info',
    title: 'Carbon credit minted',
    message: 'New carbon credit GR-VCS-2024-IN-48291 has been minted for your portfolio.',
    time: '1 week ago',
    read: true,
    category: 'carbon',
  },
];

class NotificationService {
  constructor() {
    this.notifications = [...mockNotifications];
  }

  async getNotifications() {
    await delay();
    return [...this.notifications];
  }

  async getUnreadCount() {
    await delay();
    return this.notifications.filter((n) => !n.read).length;
  }

  async markAsRead(id) {
    await delay(100);
    const notification = this.notifications.find((n) => n.id === id);
    if (notification) {
      notification.read = true;
    }
    return { success: true };
  }

  async markAllAsRead() {
    await delay(150);
    this.notifications.forEach((n) => {
      n.read = true;
    });
    return { success: true };
  }

  async getActivityFeed() {
    await delay();
    return this.notifications.map((n) => ({
      title: n.title,
      detail: n.message,
      time: n.time,
      type: n.type,
    }));
  }
}

export const notificationService = new NotificationService();
