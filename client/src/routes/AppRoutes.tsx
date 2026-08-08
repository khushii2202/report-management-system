import { Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "../guards/ProtectedRoute";
import { AppLayout } from "../components/layout/AppLayout";
import { ROUTE_ACCESS } from "../constants/permissions";

import { Login } from "../pages/auth/Login";
import { Register } from "../pages/auth/Register";
import { AcceptInvite } from "../pages/auth/AcceptInvite";
import { Dashboard } from "../pages/Dashboard";
import { FileManager } from "../pages/FileManager";
import { UserManagement } from "../pages/UserManagement";
import { Settings } from "../pages/Settings";
import { NotFound } from "../pages/NotFound";
import { Forbidden } from "../pages/Forbidden";

export const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/invite/accept" element={<AcceptInvite />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={ROUTE_ACCESS["/dashboard"]}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/files"
            element={
              <ProtectedRoute roles={ROUTE_ACCESS["/files"]}>
                <FileManager />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute roles={ROUTE_ACCESS["/users"]}>
                <UserManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute roles={ROUTE_ACCESS["/settings"]}>
                <Settings />
              </ProtectedRoute>
            }
          />
        </Route>
      </Route>

      <Route path="/403" element={<Forbidden />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};
