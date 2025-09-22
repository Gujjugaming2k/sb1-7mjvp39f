import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Calendar, Users } from 'lucide-react';
import { db, Application, Shift, User, ShiftAssignment } from '../database/db';
import { format, eachDayOfInterval, parseISO } from 'date-fns';

const ShiftManagement: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedApp, setSelectedApp] = useState<number | null>(null);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [editingShift, setEditingShift] = useState<Shift | null>(null);
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [shiftAssignments, setShiftAssignments] = useState<ShiftAssignment[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedApp) {
      loadShifts();
    }
  }, [selectedApp]);

  const loadData = async () => {
    const [appsData, usersData] = await Promise.all([
      db.applications.toArray(),
      db.users.toArray()
    ]);
    setApplications(appsData);
    setUsers(usersData);
    if (appsData.length > 0 && !selectedApp) {
      setSelectedApp(appsData[0].id!);
    }
  };

  const loadShifts = async () => {
    if (selectedApp) {
      const shiftsData = await db.shifts.where('applicationId').equals(selectedApp).toArray();
      setShifts(shiftsData);
    }
  };

  const loadShiftAssignments = async (shiftId: number) => {
    const assignments = await db.shiftAssignments.where('shiftId').equals(shiftId).toArray();
    setShiftAssignments(assignments);
  };

  const handleCreateShift = async (formData: any) => {
    try {
      if (editingShift) {
        await db.shifts.update(editingShift.id!, formData);
      } else {
        await db.shifts.add({
          ...formData,
          applicationId: selectedApp!,
          createdAt: new Date()
        });
      }
      setShowShiftModal(false);
      setEditingShift(null);
      loadShifts();
    } catch (error) {
      console.error('Error saving shift:', error);
    }
  };

  const handleDeleteShift = async (shiftId: number) => {
    if (window.confirm('Are you sure you want to delete this shift?')) {
      try {
        await db.shiftAssignments.where('shiftId').equals(shiftId).delete();
        await db.shifts.delete(shiftId);
        loadShifts();
      } catch (error) {
        console.error('Error deleting shift:', error);
      }
    }
  };

  const handleAssignUser = async (date: string, userId: number) => {
    try {
      // Remove existing assignment for this date and shift
      await db.shiftAssignments.where(['shiftId', 'date']).equals([selectedShift!.id!, date]).delete();
      
      // Add new assignment only if userId is provided
      if (userId) {
        await db.shiftAssignments.add({
          shiftId: selectedShift!.id!,
          date,
          userId,
          createdAt: new Date()
        });
      }
      
      loadShiftAssignments(selectedShift!.id!);
    } catch (error) {
      console.error('Error assigning user:', error);
    }
  };

  const openAssignModal = (shift: Shift) => {
    setSelectedShift(shift);
    setShowAssignModal(true);
    loadShiftAssignments(shift.id!);
  };

  const selectedAppName = applications.find(app => app.id === selectedApp)?.name;

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Shift Management</h1>
        <p className="text-gray-600 mt-2">Manage shifts for different applications</p>
      </div>

      {/* Application Selection */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Application
        </label>
        <select
          value={selectedApp || ''}
          onChange={(e) => setSelectedApp(Number(e.target.value))}
          className="block w-full max-w-xs px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
        >
          {applications.map((app) => (
            <option key={app.id} value={app.id}>
              {app.name}
            </option>
          ))}
        </select>
      </div>

      {selectedApp && (
        <div className="bg-white rounded-lg shadow-md">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-semibold text-gray-900">
              {selectedAppName} Shifts
            </h2>
            <button
              onClick={() => setShowShiftModal(true)}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors duration-200 flex items-center"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Shift
            </button>
          </div>
          
          <div className="p-6">
            {shifts.length > 0 ? (
              <div className="space-y-4">
                {shifts.map((shift) => (
                  <div key={shift.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-lg font-medium text-gray-900">{shift.name}</h3>
                        <p className="text-sm text-gray-600">Shift {shift.shiftNumber}</p>
                        <p className="text-sm text-gray-600">
                          {format(parseISO(shift.startDate), 'MMM dd, yyyy')} - {format(parseISO(shift.endDate), 'MMM dd, yyyy')}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => openAssignModal(shift)}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors duration-200 flex items-center"
                        >
                          <Users className="w-4 h-4 mr-1" />
                          Assign
                        </button>
                        <button
                          onClick={() => {
                            setEditingShift(shift);
                            setShowShiftModal(true);
                          }}
                          className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700 transition-colors duration-200 flex items-center"
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteShift(shift.id!)}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors duration-200 flex items-center"
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-8">No shifts found for this application</p>
            )}
          </div>
        </div>
      )}

      {/* Shift Modal */}
      {showShiftModal && (
        <ShiftModal
          shift={editingShift}
          onSave={handleCreateShift}
          onClose={() => {
            setShowShiftModal(false);
            setEditingShift(null);
          }}
        />
      )}

      {/* Assignment Modal */}
      {showAssignModal && selectedShift && (
        <AssignmentModal
          shift={selectedShift}
          users={users}
          assignments={shiftAssignments}
          onAssign={handleAssignUser}
          onClose={() => {
            setShowAssignModal(false);
            setSelectedShift(null);
          }}
        />
      )}
    </div>
  );
};

// Shift Modal Component
const ShiftModal: React.FC<{
  shift?: Shift | null;
  onSave: (data: any) => void;
  onClose: () => void;
}> = ({ shift, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: shift?.name || '',
    shiftNumber: shift?.shiftNumber || 1,
    startDate: shift?.startDate || '',
    endDate: shift?.endDate || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold mb-4">
          {shift ? 'Edit Shift' : 'Create New Shift'}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shift Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shift Number
            </label>
            <input
              type="number"
              min="1"
              value={formData.shiftNumber}
              onChange={(e) => setFormData({ ...formData, shiftNumber: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={formData.startDate}
              onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={formData.endDate}
              onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors duration-200"
            >
              {shift ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Assignment Modal Component
const AssignmentModal: React.FC<{
  shift: Shift;
  users: User[];
  assignments: ShiftAssignment[];
  onAssign: (date: string, userId: number) => void;
  onClose: () => void;
}> = ({ shift, users, assignments, onAssign, onClose }) => {
  const dates = eachDayOfInterval({
    start: parseISO(shift.startDate),
    end: parseISO(shift.endDate)
  });

  const getAssignedUser = (date: string) => {
    const assignment = assignments.find(a => a.date === date);
    return assignment ? users.find(u => u.id === assignment.userId) : null;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-96 overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">
          Assign Users to {shift.name} (Shift {shift.shiftNumber})
        </h3>
        <div className="space-y-3">
          {dates.map(date => {
            const dateStr = format(date, 'yyyy-MM-dd');
            const assignedUser = getAssignedUser(dateStr);
            
            return (
              <div key={dateStr} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="font-medium text-gray-900">
                  {format(date, 'MMM dd, yyyy')}
                </span>
                <div className="flex items-center space-x-2">
                  {assignedUser && (
                    <span className="text-sm text-gray-600 mr-2">
                      Currently: {assignedUser.name}
                    </span>
                  )}
                  <select
                    value={assignedUser?.id || ''}
                    onChange={(e) => {
                      const userId = e.target.value ? Number(e.target.value) : 0;
                      if (userId) {
                        onAssign(dateStr, userId);
                      }
                    }}
                    className="px-3 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select User</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700 transition-colors duration-200"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShiftManagement;