import { useState, useEffect } from 'react';
import { LogOut, RefreshCw, Calendar, DollarSign, Search, X, Plus, Menu as MenuIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { CashierLogin } from './CashierLogin';
import { Badge } from './ui/badge';
import { ManualOrderEntry } from './ManualOrderEntry';
import { MenuManagement } from './MenuManagement';
import { Order } from '../types';

interface CashierDashboardProps {
  onLogout: () => void;
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: 'pending' | 'served' | 'cancelled') => void;
  onRefreshOrders: () => void;
}

export function CashierDashboard({ onLogout, orders, onUpdateOrderStatus, onRefreshOrders }: CashierDashboardProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastRefresh, setLastRefresh] = useState(new Date());
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [showMenuManagement, setShowMenuManagement] = useState(false);

  useEffect(() => {
    // Auto-refresh timestamp every 5 seconds
    const interval = setInterval(() => {
      setLastRefresh(new Date());
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const handleServeOrder = (orderId: string) => {
    onUpdateOrderStatus(orderId, 'served');
  };

  const handleCancelOrder = (orderId: string) => {
    onUpdateOrderStatus(orderId, 'cancelled');
  };

  const handleManualOrderSuccess = (orderId: string, tokenNo: string) => {
    alert(`Order created successfully!\nOrder ID: ${orderId}\nToken: ${tokenNo}`);
    onRefreshOrders();
  };

  const formatTime = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date | string) => {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  if (!isAuthenticated) {
    return <CashierLogin onLogin={() => setIsAuthenticated(true)} />;
  }

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const completedOrders = orders.filter((o) => o.status === 'served' || o.status === 'cancelled');
  
  const filteredOrders = (orderList: Order[]) => {
    if (!searchTerm) return orderList;
    return orderList.filter(
      (order) =>
        order.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.tokenNo.includes(searchTerm) ||
        order.customerEmail?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customerCollegeId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        order.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const todayTotal = orders
    .filter((o) => o.status === 'served')
    .reduce((sum, order) => sum + order.amount, 0);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h1 className="text-xl">CoLun Cashier</h1>
              <p className="text-sm text-blue-100">Live Order Management</p>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-white border-white hover:bg-blue-700"
                onClick={() => setShowMenuManagement(true)}
              >
                <MenuIcon className="w-4 h-4 mr-2" />
                Menu
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-white border-white hover:bg-blue-700"
                onClick={onLogout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span>Live • Last refresh: {formatTime(lastRefresh)}</span>
            </div>
            <button
              onClick={() => {
                setLastRefresh(new Date());
                onRefreshOrders();
              }}
              className="flex items-center gap-1 hover:text-blue-100"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="p-4 bg-white border-b">
        <div className="max-w-4xl mx-auto grid grid-cols-3 gap-3">
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                <span className="text-lg">🔴</span>
              </div>
              <div>
                <p className="text-xs text-gray-600">Pending</p>
                <p className="text-xl">{pendingOrders.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                <Calendar className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-gray-600">Today</p>
                <p className="text-xl">{orders.length}</p>
              </div>
            </div>
          </Card>
          <Card className="p-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-gray-600">Total</p>
                <p className="text-lg">₹{todayTotal}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="p-4 bg-white border-b">
        <div className="max-w-4xl mx-auto">
          <Button
            onClick={() => setShowManualEntry(true)}
            className="w-full bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Cash Order / Manual Entry
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-4 max-w-4xl mx-auto">
        <Tabs defaultValue="pending" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="pending">
              Pending Orders ({pendingOrders.length})
            </TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-3">
            {pendingOrders.length === 0 ? (
              <Card className="p-8 text-center">
                <p className="text-gray-500">No pending orders</p>
                <p className="text-sm text-gray-400 mt-2">New orders will appear here automatically</p>
              </Card>
            ) : (
              <div className="space-y-3">
                <h2 className="text-lg text-gray-700">Live Tokens</h2>
                {filteredOrders(pendingOrders).map((order) => (
                  <Card key={order.id} className="p-4 border-l-4 border-l-red-500">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="bg-red-100 px-4 py-2 rounded-lg">
                          <p className="text-2xl text-red-600">{order.tokenNo}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">{order.id}</p>
                          <p className="text-xs text-gray-500">{formatTime(order.timestamp)}</p>
                          {order.customerEmail && (
                            <p className="text-xs text-blue-600 mt-1">
                              {order.customerCollegeId} • {order.customerEmail}
                            </p>
                          )}
                        </div>
                      </div>
                      <p className="text-lg text-green-600">₹{order.amount}</p>
                    </div>
                    
                    <div className="mb-3">
                      <p className="text-xs text-gray-600 mb-1">Items:</p>
                      <div className="flex flex-wrap gap-1">
                        {order.items.map((item, idx) => (
                          <Badge key={idx} variant="secondary">
                            {item.quantity}x {item.name}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700"
                        onClick={() => handleServeOrder(order.id)}
                      >
                        Served
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 text-red-600 border-red-300 hover:bg-red-50"
                        onClick={() => handleCancelOrder(order.id)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by Order ID, Token, Email..."
                className="pl-9 pr-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-2">
              {filteredOrders(completedOrders).map((order) => (
                <Card key={order.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="bg-gray-100 px-2 py-1 rounded text-sm">{order.tokenNo}</span>
                        <Badge variant={order.status === 'served' ? 'default' : 'destructive'}>
                          {order.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600">{order.id}</p>
                      <p className="text-xs text-gray-500">{formatDate(order.timestamp)} • {formatTime(order.timestamp)}</p>
                      {order.customerEmail && (
                        <p className="text-xs text-blue-600 mt-1">
                          {order.customerCollegeId}
                        </p>
                      )}
                    </div>
                    <p className="text-lg">₹{order.amount}</p>
                  </div>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Manual Order Entry Modal */}
      {showManualEntry && (
        <ManualOrderEntry
          onClose={() => setShowManualEntry(false)}
          onSuccess={handleManualOrderSuccess}
        />
      )}

      {/* Menu Management Modal */}
      {showMenuManagement && (
        <MenuManagement
          onClose={() => setShowMenuManagement(false)}
        />
      )}
    </div>
  );
}