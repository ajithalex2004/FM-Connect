import React from 'react';
import { Routes, Route, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import RequestList from './pages/RequestList';
import RequestHistory from './pages/RequestHistory';
import CreateRequest from './pages/CreateRequest';
import RequestDetails from './pages/RequestDetails';
import InventoryMaster from './pages/InventoryMaster';
import TechnicianMaster from './pages/TechnicianMaster';
import SkillSetManager from './pages/SkillSetManager';
import MyInventory from './pages/MyInventory';
import AssetMaster from './pages/AssetMaster';
import CorporateMaster from './pages/CorporateMaster';
import PropertyManager from './pages/PropertyManager';
import PPMManager from './pages/PPMManager';
import ServiceMaster from './pages/ServiceMaster';
import InvoiceList from './pages/InvoiceList';
import InvoiceDetails from './pages/InvoiceDetails';
import CommandCenter from './pages/CommandCenter';
import ProtectedRoute from './components/ProtectedRoute';
import './index.css';

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={
          <div className="flex h-screen bg-gray-50">
            <Sidebar />
            <div className="flex-1 flex flex-col overflow-hidden">
              <Header />
              <div className="flex-1 overflow-auto p-8">
                <Outlet />
              </div>
            </div>
          </div>
        }>
          {/* Common Routes */}
          <Route path="/" element={<Dashboard />} />
          <Route path="requests" element={<RequestList />} />
          <Route path="requests/history" element={<RequestHistory />} />
          <Route path="requests/new" element={<CreateRequest />} />
          <Route path="requests/new" element={<CreateRequest />} />
          <Route path="requests/:id" element={<RequestDetails />} />
          <Route path="aims/command-center" element={<CommandCenter />} />

          {/* Admin/Manager Only */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'manager']} />}>
            <Route path="technicians" element={<TechnicianMaster />} />
            <Route path="ppm" element={<PPMManager />} />
            <Route path="service-master" element={<ServiceMaster />} />
            <Route path="corporates" element={<CorporateMaster />} />
            <Route path="properties" element={<PropertyManager />} />
            <Route path="invoices" element={<InvoiceList />} />
            <Route path="invoices/:id" element={<InvoiceDetails />} />
          </Route>

          {/* Admin/Manager/Technician */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'manager', 'technician']} />}>
            <Route path="technicians" element={<TechnicianMaster />} />
            <Route path="skill-sets" element={<SkillSetManager />} />
            <Route path="inventory" element={<InventoryMaster />} />
            <Route path="assets" element={<AssetMaster />} />
          </Route>

          {/* Technician Only (Explicitly, though they can access shared ones) */}
          <Route element={<ProtectedRoute allowedRoles={['technician']} />}>
            <Route path="my-inventory" element={<MyInventory />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
