import { useState, useEffect } from "react";
import { ShieldCheck } from "lucide-react";
import { LoginSelection } from "./components/LoginSelection";
import { CustomerLogin } from "./components/CustomerLogin";
import { CustomerOrder } from "./components/CustomerOrder";
import { CashierDashboard } from "./components/CashierDashboard";
import { AdminLogin } from "./components/AdminLogin";
import { AdminPanel } from "./components/AdminPanel";
import { Order, UserData } from "./types";
import { orderAPI } from "./api/client";
import { projectId } from "../../utils/supabase/info";

type ViewType =
  | "login"
  | "customer-login"
  | "customer"
  | "cashier";

export default function App() {
  const [currentView, setCurrentView] =
    useState<ViewType>("login");
  const [userData, setUserData] = useState<UserData | null>(
    null,
  );
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);

  // Fetch orders from backend
  const fetchOrders = async () => {
    try {
      const response = await orderAPI.getAll();
      if (response.orders) {
        // Convert timestamp strings to Date objects
        const ordersWithDates = response.orders.map(
          (order: any) => ({
            ...order,
            timestamp: new Date(order.timestamp),
          }),
        );
        setOrders(ordersWithDates);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    }
  };

  // Auto-refresh orders every 5 seconds when on cashier dashboard
  useEffect(() => {
    if (currentView === "cashier") {
      fetchOrders();
      const interval = setInterval(fetchOrders, 5000);
      return () => clearInterval(interval);
    }
  }, [currentView]);

  // Initial load of orders and backend check
  useEffect(() => {
    const initialize = async () => {
      try {
        // Test backend connectivity
        const healthCheck = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-d1975a47/health`);
        const health = await healthCheck.json();
        console.log('Backend health check:', health);
        
        await fetchOrders();
      } catch (error) {
        console.error("Initialization error:", error);
      } finally {
        setInitializing(false);
      }
    };

    initialize();
  }, []);

  const handleCustomerLogin = (data: UserData) => {
    setUserData(data);
    setCurrentView("customer");
  };

  const handleCustomerBack = () => {
    setUserData(null);
    setCurrentView("customer-login");
  };

  const handleAddOrder = async (newOrder: Order) => {
    // Optimistically add to UI
    setOrders((prev) => [...prev, newOrder]);
    // Backend will be called from CustomerOrder component
  };

  const handleUpdateOrderStatus = async (
    orderId: string,
    status: "pending" | "served" | "cancelled",
  ) => {
    try {
      // Optimistically update UI
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status } : order,
        ),
      );

      // Update in backend
      const response = await orderAPI.updateStatus(
        orderId,
        status,
      );
      if (!response.success) {
        console.error(
          "Failed to update order status:",
          response.error,
        );
        // Revert on error
        fetchOrders();
      }
    } catch (error) {
      console.error("Error updating order status:", error);
      // Revert on error
      fetchOrders();
    }
  };

  if (initializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg text-gray-700">
            Initializing CoLun...
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Setting up backend services
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {currentView === "login" && (
        <LoginSelection
          onSelectRole={(role) => {
            if (role === "customer") {
              setCurrentView("customer-login");
            } else {
              setCurrentView(role as ViewType);
            }
          }}
        />
      )}
      {currentView === "customer-login" && (
        <CustomerLogin
          onLogin={handleCustomerLogin}
          onBack={() => setCurrentView("login")}
        />
      )}
      {currentView === "customer" && (
        <CustomerOrder
          onBack={handleCustomerBack}
          userData={userData}
          onAddOrder={handleAddOrder}
        />
      )}
      {currentView === "cashier" && (
        <CashierDashboard
          onLogout={() => setCurrentView("login")}
          orders={orders}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onRefreshOrders={fetchOrders}
        />
      )}
      {showAdminLogin && (
        <AdminLogin
          onLogin={() => {
            setShowAdminLogin(false);
            setShowAdminPanel(true);
          }}
          onClose={() => setShowAdminLogin(false)}
        />
      )}
      {showAdminPanel && (
        <AdminPanel
          onClose={() => setShowAdminPanel(false)}
        />
      )}

      {/* Admin Access Button */}
      {!showAdminLogin && !showAdminPanel && (
        <button
          onClick={() => setShowAdminLogin(true)}
          className="fixed top-4 right-4 p-3 bg-purple-600 hover:bg-purple-700 text-white rounded-full shadow-lg transition-transform hover:scale-110 z-40"
          title="Admin Login"
        >
          <ShieldCheck className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}