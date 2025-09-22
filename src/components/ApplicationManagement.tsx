import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, Settings } from 'lucide-react';
import { db, Application } from '../database/db';
import { format } from 'date-fns';

const ApplicationManagement: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingApp, setEditingApp] = useState<Application | null>(null);

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    const appsData = await db.applications.orderBy('createdAt').reverse().toArray();
    setApplications(appsData);
  };

  const handleSaveApplication = async (appData: Omit<Application, 'id' | 'createdAt'>) => {
    try {
      if (editingApp) {
        await db.applications.update(editingApp.id!, appData);
      } else {
        await db.applications.add({
          ...appData,
          createdAt: new Date()
        });
      }
      setShowModal(false);
      setEditingApp(null);
      loadApplications();
    } catch (error) {
      console.error('Error saving application:', error);
    }
  };

  const handleDeleteApplication = async (appId: number) => {
    if (window.confirm('Are you sure you want to delete this application? This will also delete all related shifts.')) {
      try {
        // Delete all shifts and their assignments for this application
        const shifts = await db.shifts.where('applicationId').equals(appId).toArray();
        for (const shift of shifts) {
          await db.shiftAssignments.where('shiftId').equals(shift.id!).delete();
        }
        await db.shifts.where('applicationId').equals(appId).delete();
        await db.applications.delete(appId);
        loadApplications();
      } catch (error) {
        console.error('Error deleting application:', error);
      }
    }
  };

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Application Management</h1>
        <p className="text-gray-600 mt-2">Manage applications for shift scheduling</p>
      </div>

      <div className="bg-white rounded-lg shadow-md">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">Applications</h2>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors duration-200 flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Application
          </button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
          {applications.map((app) => (
            <div key={app.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow duration-200">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center">
                  <div className="bg-blue-100 rounded-lg p-2 mr-3">
                    <Settings className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">{app.name}</h3>
                    <p className="text-sm text-gray-500">
                      Created {format(app.createdAt, 'MMM dd, yyyy')}
                    </p>
                  </div>
                </div>
              </div>
              
              <p className="text-gray-600 text-sm mb-4">{app.description}</p>
              
              <div className="flex justify-end space-x-2">
                <button
                  onClick={() => {
                    setEditingApp(app);
                    setShowModal(true);
                  }}
                  className="text-blue-600 hover:text-blue-800 transition-colors duration-200 flex items-center text-sm"
                >
                  <Edit className="w-4 h-4 mr-1" />
                  Edit
                </button>
                <button
                  onClick={() => handleDeleteApplication(app.id!)}
                  className="text-red-600 hover:text-red-800 transition-colors duration-200 flex items-center text-sm"
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </button>
              </div>
            </div>
          ))}
          
          {applications.length === 0 && (
            <div className="col-span-full text-center py-8 text-gray-500">
              No applications found. Create your first application to get started.
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <ApplicationModal
          application={editingApp}
          onSave={handleSaveApplication}
          onClose={() => {
            setShowModal(false);
            setEditingApp(null);
          }}
        />
      )}
    </div>
  );
};

// Application Modal Component
const ApplicationModal: React.FC<{
  application?: Application | null;
  onSave: (data: Omit<Application, 'id' | 'createdAt'>) => void;
  onClose: () => void;
}> = ({ application, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    name: application?.name || '',
    description: application?.description || ''
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold mb-4">
          {application ? 'Edit Application' : 'Create New Application'}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Application Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., Power BI, OAS, Spotfire"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              placeholder="Brief description of the application"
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
              {application ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApplicationManagement;