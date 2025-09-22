import React, { useEffect, useState } from 'react';
import { Calendar, Users, Settings, BarChart3 } from 'lucide-react';
import { db, Application, User, Shift } from '../database/db';
import { format } from 'date-fns';

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState({
    applications: 0,
    users: 0,
    shifts: 0,
    activeShifts: 0
  });
  const [recentShifts, setRecentShifts] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    const [applications, users, shifts] = await Promise.all([
      db.applications.toArray(),
      db.users.toArray(),
      db.shifts.toArray()
    ]);

    const today = new Date().toISOString().split('T')[0];
    const activeShifts = shifts.filter(shift => 
      shift.startDate <= today && shift.endDate >= today
    );

    setStats({
      applications: applications.length,
      users: users.length,
      shifts: shifts.length,
      activeShifts: activeShifts.length
    });

    // Get recent shifts with application names
    const recent = await Promise.all(
      shifts.slice(-5).map(async (shift) => {
        const app = await db.applications.get(shift.applicationId);
        return { ...shift, applicationName: app?.name };
      })
    );
    setRecentShifts(recent.reverse());
  };

  const statCards = [
    {
      title: 'Total Applications',
      value: stats.applications,
      icon: Settings,
      color: 'bg-blue-500'
    },
    {
      title: 'Total Users',
      value: stats.users,
      icon: Users,
      color: 'bg-green-500'
    },
    {
      title: 'Total Shifts',
      value: stats.shifts,
      icon: Calendar,
      color: 'bg-purple-500'
    },
    {
      title: 'Active Shifts',
      value: stats.activeShifts,
      icon: BarChart3,
      color: 'bg-amber-500'
    }
  ];

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-2">Welcome to the Shift Management System</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((card, index) => (
          <div key={index} className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-200">
            <div className="flex items-center">
              <div className={`${card.color} rounded-lg p-3 mr-4`}>
                <card.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className="text-2xl font-bold text-gray-900">{card.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Recent Shifts */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">Recent Shifts</h2>
        </div>
        <div className="p-6">
          {recentShifts.length > 0 ? (
            <div className="space-y-4">
              {recentShifts.map((shift) => (
                <div key={shift.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <h3 className="font-medium text-gray-900">{shift.name}</h3>
                    <p className="text-sm text-gray-600">{shift.applicationName}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">
                      {format(new Date(shift.startDate), 'MMM dd')} - {format(new Date(shift.endDate), 'MMM dd')}
                    </p>
                    <p className="text-xs text-gray-500">Shift {shift.shiftNumber}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-600 text-center py-8">No shifts created yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;