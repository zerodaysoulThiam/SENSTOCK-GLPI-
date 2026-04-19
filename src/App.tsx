import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import TicketList from "./pages/TicketList";
import TicketDetail from "./pages/TicketDetail";
import NewTicket from "./pages/NewTicket";
import KnowledgeBase from "./pages/KnowledgeBase";
import Assets from "./pages/Assets";
import Leaderboard from "./pages/Leaderboard";
import NocDashboard from "./pages/NocDashboard";
import DependencyGraph from "./pages/DependencyGraph";
import TimeMachine from "./pages/TimeMachine";
import Datacenter3D from "./pages/Datacenter3D";
import CommanderMode from "./pages/CommanderMode";
import AssetScan from "./pages/AssetScan";
import UsersPage from "./pages/UsersPage";
import Reports from "./pages/Reports";
import AISupport from "./pages/AISupport";
import SettingsPage from "./pages/SettingsPage";
import Auth from "./pages/Auth";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import Unsubscribe from "./pages/Unsubscribe";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<Auth />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tickets" element={<TicketList />} />
              <Route path="/tickets/:id" element={<TicketDetail />} />
              <Route path="/tickets/new" element={<NewTicket />} />
              <Route path="/knowledge" element={<KnowledgeBase />} />
              <Route path="/assets" element={<Assets />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/noc" element={<NocDashboard />} />
              <Route path="/graph" element={<DependencyGraph />} />
              <Route path="/time-machine" element={<TimeMachine />} />
              <Route path="/datacenter" element={<Datacenter3D />} />
              <Route path="/commander" element={<CommanderMode />} />
              <Route path="/asset-scan/:id" element={<AssetScan />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/ai-support" element={<AISupport />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="/unsubscribe" element={<Unsubscribe />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
