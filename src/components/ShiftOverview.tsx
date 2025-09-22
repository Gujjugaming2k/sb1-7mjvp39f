import React, { useEffect, useState } from 'react';
import { db, Application, Shift, User, ShiftAssignment } from '../database/db';
import { format, parseISO, eachDayOfInterval } from 'date-fns';

interface ShiftOverviewData {
  application: Application;
  shifts: Array<{
    shift: Shift;
    assignments: Array<{
      date: string;
      user: User | null;
    }>;
  }>;
}

const ShiftOverview: React.FC = () => {
  const [overviewData, setOverviewData] = useState<ShiftOverviewData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOverviewData();
  }, []);

  const loadOverviewData = async () => {
    try {
      const applications = await db.applications.toArray();
      const users = await db.users.toArray();
      
      const data = await Promise.all(
        applications.map(async (app) => {
          const shifts = await db.shifts.where('applicationId').equals(app.id!).toArray();
          
          const shiftsWithAssignments = await Promise.all(
            shifts.map(async (shift) => {
              const assignments = await db.shiftAssignments.where('shiftId').equals(shift.id!).toArray();
              const dates = eachDayOfInterval({
                start: parseISO(shift.startDate),
                end: parseISO(shift.endDate)
              });
              
              const assignmentsWithUsers = dates.map(date => {
                const dateStr = format(date, 'yyyy-MM-dd');
                const assignment = assignments.find(a => a.date === dateStr);
                const user = assignment ? users.find(u => u.id === assignment.userId) || null : null;
                
                return {
                  date: dateStr,
                  user
                };
              });
              
              return {
                shift,
                assignments: assignmentsWithUsers
              };
            })
          );
          
          return {
            application: app,
            shifts: shiftsWithAssignments
          };
        })
      );
      
      setOverviewData(data);
    } catch (error) {
      console.error('Error loading overview data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Get all unique dates across all shifts for an application
  const getAllDatesForApp = (appData: ShiftOverviewData) => {
    const allDates = new Set<string>();
    appData.shifts.forEach(shiftData => {
      shiftData.assignments.forEach(assignment => {
        allDates.add(assignment.date);
      });
    });
    return Array.from(allDates).sort();
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg text-gray-600">Loading shift overview...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">All Shifts Overview</h1>
        <p className="text-gray-600 mt-2">View all application shift plans in one place</p>
      </div>

      <div className="space-y-8">
        {overviewData.map((appData) => {
          const allDates = getAllDatesForApp(appData);
          
          return (
            <div key={appData.application.id} className="bg-white rounded-lg shadow-md overflow-hidden">
              <div className="px-6 py-4 bg-blue-50 border-b border-blue-200">
                <h2 className="text-2xl font-semibold text-blue-900">
                  {appData.application.name}
                </h2>
                <p className="text-blue-700 text-sm">{appData.application.description}</p>
              </div>
              
              <div className="p-6">
                {appData.shifts.length > 0 && allDates.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="min-w-full border-collapse">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="px-4 py-3 text-left text-sm font-semibold text-gray-900 border border-gray-200 min-w-32">
                            Shift
                          </th>
                          {allDates.map(date => (
                            <th key={date} className="px-3 py-3 text-center text-sm font-semibold text-gray-900 border border-gray-200 min-w-24">
                              <div className="flex flex-col">
                                <span>{format(parseISO(date), 'MMM dd')}</span>
                                <span className="text-xs text-gray-500 font-normal">
                                  {format(parseISO(date), 'yyyy')}
                                </span>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white">
                        {appData.shifts.map((shiftData, shiftIndex) => (
                          <tr key={shiftData.shift.id} className={shiftIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="px-4 py-3 border border-gray-200">
                              <div className="font-medium text-gray-900">
                                {shiftData.shift.name}
                              </div>
                              <div className="text-sm text-gray-500">
                                Shift {shiftData.shift.shiftNumber}
                              </div>
                              <div className="text-xs text-gray-400 mt-1">
                                {format(parseISO(shiftData.shift.startDate), 'MMM dd')} - {format(parseISO(shiftData.shift.endDate), 'MMM dd')}
                              </div>
                            </td>
                            {allDates.map(date => {
                              const assignment = shiftData.assignments.find(a => a.date === date);
                              const isInShiftRange = date >= shiftData.shift.startDate && date <= shiftData.shift.endDate;
                              
                              return (
                                <td key={date} className="px-3 py-3 text-center border border-gray-200">
                                  {isInShiftRange ? (
                                    assignment?.user ? (
                                      <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                                        {assignment.user.name}
                                      </span>
                                    ) : (
                                      <span className="inline-block bg-gray-100 text-gray-500 px-2 py-1 rounded-full text-xs">
                                        Unassigned
                                      </span>
                                    )
                                  ) : (
                                    <span className="text-gray-300">-</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-gray-600 text-center py-8">
                    No shifts created for this application yet
                  </p>
                )}
              </div>
            </div>
          );
        })}
        
        {overviewData.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <p className="text-gray-600">No applications or shifts found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShiftOverview;