import Dexie, { Table } from 'dexie';

export interface User {
  id?: number;
  name: string;
  email: string;
  role: 'admin' | 'editor';
  createdAt: Date;
}

export interface Application {
  id?: number;
  name: string;
  description: string;
  createdAt: Date;
}

export interface Shift {
  id?: number;
  applicationId: number;
  shiftNumber: number;
  name: string;
  startDate: string;
  endDate: string;
  createdAt: Date;
}

export interface ShiftAssignment {
  id?: number;
  shiftId: number;
  date: string;
  userId: number;
  createdAt: Date;
}

export class ShiftManagementDB extends Dexie {
  users!: Table<User>;
  applications!: Table<Application>;
  shifts!: Table<Shift>;
  shiftAssignments!: Table<ShiftAssignment>;

  constructor() {
    super('ShiftManagementDB');
    this.version(1).stores({
      users: '++id, name, email, role, createdAt',
      applications: '++id, name, description, createdAt',
      shifts: '++id, applicationId, shiftNumber, name, startDate, endDate, createdAt',
      shiftAssignments: '++id, shiftId, date, userId, createdAt'
    });
    this.version(2).stores({
      users: '++id, name, email, role, createdAt',
      applications: '++id, name, description, createdAt',
      shifts: '++id, applicationId, shiftNumber, name, startDate, endDate, createdAt',
      shiftAssignments: '++id, shiftId, date, userId, createdAt, [shiftId+date]'
    });
  }
}

export const db = new ShiftManagementDB();

// Initialize with sample data
export const initializeDatabase = async () => {
  const userCount = await db.users.count();
  
  if (userCount === 0) {
    // Add sample admin user
    await db.users.add({
      name: 'Admin User',
      email: 'admin@company.com',
      role: 'admin',
      createdAt: new Date()
    });

    // Add sample users
    await db.users.bulkAdd([
      { name: 'Mehul', email: 'mehul@company.com', role: 'editor', createdAt: new Date() },
      { name: 'Neethi', email: 'neethi@company.com', role: 'editor', createdAt: new Date() },
      { name: 'Dhinil', email: 'dhinil@company.com', role: 'editor', createdAt: new Date() }
    ]);

    // Add sample applications
    await db.applications.bulkAdd([
      { name: 'Power BI', description: 'Business Intelligence and Analytics Platform', createdAt: new Date() },
      { name: 'OAS', description: 'Oracle Analytics Server', createdAt: new Date() },
      { name: 'Spotfire', description: 'Analytics and Data Visualization Platform', createdAt: new Date() }
    ]);
  }
};