import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Dashboard from "./components/Dashboard";
import Home from "./components/Home";
import Login from "./components/Login";
import Register from "./components/Register";
import AdminDashboard from "./components/AdminDashboard";

function CitizenRoute({ children }) {
  const token = localStorage.getItem("token");
  const rawUser = localStorage.getItem("civic_user");
  if (!token || !rawUser) {
    return <Navigate to="/login?role=citizen" replace />;
  }
  try {
    const parsed = JSON.parse(rawUser);
    if (parsed?.role && parsed.role !== "citizen") {
      return <Navigate to="/login?role=citizen" replace />;
    }
  } catch {
    return <Navigate to="/login?role=citizen" replace />;
  }
  return children;
}

function AdminRoute({ children }) {
  const adminToken = localStorage.getItem("admin_token");
  const rawAdmin = localStorage.getItem("admin_user");
  if (!adminToken || !rawAdmin) {
    // If logged in as citizen, bounce back to citizen dashboard
    if (localStorage.getItem("token") && localStorage.getItem("civic_user")) {
      return <Navigate to="/dashboard" replace />;
    }
    return <Navigate to="/login?role=admin" replace />;
  }
  try {
    const parsed = JSON.parse(rawAdmin);
    if (parsed?.role !== "admin") {
      return <Navigate to="/login?role=admin" replace />;
    }
  } catch {
    return <Navigate to="/login?role=admin" replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin/login" element={<Login defaultRole="admin" />} />

        {/* Protected Citizen routes */}
        <Route
          path="/dashboard"
          element={
            <CitizenRoute>
              <Dashboard />
            </CitizenRoute>
          }
        />
        <Route path="/track" element={<Navigate to="/dashboard" replace />} />

        {/* Protected Administrator routes */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route
          path="/admin/dashboard"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
