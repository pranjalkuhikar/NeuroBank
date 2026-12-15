import { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Transfer from "./pages/Transfer";
import History from "./pages/History";
import NotFound from "./pages/NotFound";
import ProtectedRoute from "./components/ProtectedRoute";
import TransactionPinModal from "./components/TransactionPinModal";

import Accounts from "./pages/Accounts";
import ProfilePage from "./pages/ProfilePage";
import { useTheme } from "./context/ThemeContext";
import { useProfileQuery } from "./services/auth.api";

const ProtectedLayout = ({ children }) => {
  const { theme } = useTheme();
  const location = useLocation();
  const { data: profile } = useProfileQuery();
  const [pinPromptDismissed, setPinPromptDismissed] = useState(false);

  const userLoaded = Boolean(profile?.user);
  const needsPin = userLoaded && !profile.user.hasPin;
  const isTransferRoute = location.pathname === "/transfer";
  const showPinPrompt = needsPin && !isTransferRoute && !pinPromptDismissed;

  return (
    <div className={`app-shell flex min-h-screen w-full flex-col bg-[#f3f6fc] text-[#172338] transition-colors duration-300 dark:bg-[#091321] dark:text-white ${theme === "dark" ? "dark" : ""}`}>
      <Sidebar />
      <div className="flex min-h-0 flex-1 flex-col">
        {children}
      </div>
      <TransactionPinModal
        isOpen={showPinPrompt}
        mode="setup"
        allowDismiss
        onDismiss={() => setPinPromptDismissed(true)}
        onSuccess={() => setPinPromptDismissed(true)}
      />
    </div>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<ProtectedLayout><Dashboard /></ProtectedLayout>} />
          <Route path="/transfer" element={<ProtectedLayout><Transfer /></ProtectedLayout>} />
          <Route path="/accounts" element={<ProtectedLayout><Accounts /></ProtectedLayout>} />
          <Route path="/history" element={<ProtectedLayout><History /></ProtectedLayout>} />
          <Route path="/profile" element={<ProtectedLayout><ProfilePage /></ProtectedLayout>} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<ProtectedLayout><NotFound /></ProtectedLayout>} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
