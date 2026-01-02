import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Dashboard from "./components/Dashboard/Dashboard.tsx";
import Conversations from "./pages/Conversations";
import Customers from "./pages/Customers";

import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Settings from "./pages/Settings";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Users from "./pages/Users";
import Campaigns from "./components/campaign/Campaigns.tsx";
import CampaignsList from "./components/campaign/CampaignsList.tsx";
import CampaignRecipients from "./components/campaign/CampaignRecipients.tsx";
import CampaignLogs from "./components/campaign/CampaignLogs.tsx";

import Automations from "./pages/Automation";
import { AppLayout } from "./components/Layout/AppLayout.tsx";
import CreateCampaign from "./pages/CreateCampaign";
import CampaignHistory from './components/campaign/CampaignHistory';
import CampaignReports from './pages/CampaignReports';
import Analytics from "./pages/Analytics";
import CreateTemplate from "./pages/CreateTemplate";
import Templates from "./pages/Templates";
import EditTemplate from "./pages/EditTemplate";
import { CreateTemplateForm } from "./components/templates/CreateTemplateForm";
import Logs from "./pages/Logs";
import Flows from "./pages/Flows";
import Organizations from "./pages/Organizations";
import Roles from "./pages/Roles";

const queryClient = new QueryClient();

// Component to redirect based on user role
function RootRedirect() {
  const { user } = useAuth();
  const isAgent = user?.role === 'AGENT' || user?.role_obj?.name === 'AGENT';
  if (isAgent) {
    return <Navigate to="/conversations" replace />;
  }
  return <Navigate to="/dashboard" replace />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Protected Routes */}
            <Route path="/" element={
              <ProtectedRoute>
                <RootRedirect />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
           
            <Route path="/conversations" element={
              <ProtectedRoute>
                <Conversations />
              </ProtectedRoute>
            } />
            <Route path="/customers" element={
              <ProtectedRoute>
                <Customers />
              </ProtectedRoute>
            } />
            <Route path="/customerdetails" element={
              <ProtectedRoute>
                <Customers />
              </ProtectedRoute>
            } />
            <Route path="/logs" element={
              <ProtectedRoute>
                <Logs />
              </ProtectedRoute>
            } />
            <Route path="/flows" element={
              <ProtectedRoute>
                <Flows />
              </ProtectedRoute>
            } />
            
            <Route path="/campaign/recipients" element={
              <ProtectedRoute>
                <CampaignRecipients />
              </ProtectedRoute>
            } />
            <Route path="/campaign/logs" element={
              <ProtectedRoute>
                <CampaignLogs />
              </ProtectedRoute>
            } />
            <Route path="/clients" element={
              <ProtectedRoute>
                <Campaigns />
              </ProtectedRoute>
            } />
            <Route path="/campaign/history" element={
              <ProtectedRoute>
                <CampaignHistory />
              </ProtectedRoute>
            } />
            <Route path="/campaign/reports" element={
              <ProtectedRoute>
                <CampaignReports />
              </ProtectedRoute>
            } />
            <Route path="/create/campaign" element={
              <ProtectedRoute>
                <CreateCampaign />
              </ProtectedRoute>
            } />
            <Route path="/users" element={
              <ProtectedRoute>
                <Users />
              </ProtectedRoute>
            } />
            <Route path="/settings" element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            } />

            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            <Route path="/automations" element={
              <ProtectedRoute>
                <AppLayout>
                  <Automations />
                </AppLayout>
              </ProtectedRoute>
            } />
            <Route path="/analytics" element={
              <ProtectedRoute>
                <Analytics />
              </ProtectedRoute>
            } />

            {/* Template Routes */}
            <Route path="/templates" element={
              <ProtectedRoute>
                <Templates />
              </ProtectedRoute>
            } />
            <Route path="/templates/create" element={
              <ProtectedRoute>
                <CreateTemplateForm onFinished={() => window.history.back()} />
              </ProtectedRoute>
            } />
            <Route path="/templates/edit/:templateName" element={
              <ProtectedRoute>
                <EditTemplate />
              </ProtectedRoute>
            } />

            {/* Organizations & Roles Routes - Super Admin only */}
            <Route path="/organizations" element={
              <ProtectedRoute>
                <Organizations />
              </ProtectedRoute>
            } />
            <Route path="/roles" element={
              <ProtectedRoute>
                <Roles />
              </ProtectedRoute>
            } />

            {/* Not Found Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>
);

export default App;
