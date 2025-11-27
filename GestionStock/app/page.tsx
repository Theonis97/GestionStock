"use client"
import { useAuth } from './contexts/AuthContext';
import Wrapper from "./components/Wrapper";
import AdminDashboard from "./components/AdminDashboard";
import StockManagerDashboard from "./components/StockManagerDashboard";
import DeliveryPersonDashboard from "./components/DeliveryPersonDashboard";
import BoutiqueManagerDashboard from "./components/BoutiqueManagerDashboard";
import CaissiereDashboard from "./components/CaissiereDashboardNew";
import ProtectedRoute from "./components/ProtectedRoute";
import LandingPage from "./components/marketing/LandingPage";

export default function Home() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4">Chargement...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <LandingPage />
  }

  const renderDashboard = () => {
    switch (user?.role) {
      case 'ADMIN':
        return <AdminDashboard />
      case 'GESTIONNAIRE_STOCK':
        return <StockManagerDashboard />
      case 'LIVREUR':
        return <DeliveryPersonDashboard />
      case 'GESTIONNAIRE_BOUTIQUE':
        return <BoutiqueManagerDashboard />
      case 'CAISSIERE_BOUTIQUE':
        return <CaissiereDashboard />
      default:
        return <StockManagerDashboard />
    }
  }

  return (
    <ProtectedRoute>
      <Wrapper>
        {renderDashboard()}
      </Wrapper>
    </ProtectedRoute>
  );
}