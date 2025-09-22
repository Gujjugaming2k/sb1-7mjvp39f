import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import ShiftManagement from './components/ShiftManagement';
import ShiftOverview from './components/ShiftOverview';
import UserManagement from './components/UserManagement';
import ApplicationManagement from './components/ApplicationManagement';
import { initializeDatabase } from './database/db';

function App() {
  useEffect(() => {
    initializeDatabase().catch(console.error);
  }, []);

  return (
    <Router>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/shifts" element={<ShiftManagement />} />
          <Route path="/overview" element={<ShiftOverview />} />
          <Route path="/users" element={<UserManagement />} />
          <Route path="/applications" element={<ApplicationManagement />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;