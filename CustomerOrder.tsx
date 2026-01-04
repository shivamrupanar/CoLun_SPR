import { useState, useEffect } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingCart, User } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { OrderSuccess } from './OrderSuccess';
import { Order, UserData, OrderItem, MenuItem } from '../types';
import { orderAPI, menuAPI } from '../api/client';

interface CustomerOrderProps {
  onBack: () => void;
  userData: UserData | null;
  onAddOrder: (order: Order) => void;
}

interface CartItem extends MenuItem {
  quantity: number;
}

export function CustomerOrder({ onBack, userData, onAddOrder }: CustomerOrderProps) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [orderDetails, setOrderDetails] = useState<{ orderId: string; tokenNo: string } | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch menu from backend
  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const response = await menuAPI.getAll();
        if (response.menu) {
          setMenuItems(response.menu.filter((item: MenuItem) => item.available));
        }
      } catch (error) {
        console.error('Error fetching menu:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchMenu();
  }, []);

  const addToCart = (item: MenuItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) => {
      return prev
        .map((i) => (i.id === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0);
    });
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const handlePayment = async () => {
    setIsProcessingPayment(true);

    try {
      // Convert cart items to order items
      const orderItems: OrderItem[] = cart.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      }));

      // Create order in backend
      const response = await orderAPI.create({
        customerEmail: userData?.email,
        customerCollegeId: userData?.collegeId,
        collegeCode: userData?.collegeCode || 'DEMO',
        items: orderItems,
        amount: total,
        paymentMethod: 'online',
      });

      if (response.success && response.order) {
        const { orderId, tokenNo } = response.order;

        // Create order object for local state
        const newOrder: Order = {
          id: orderId,
          tokenNo,
          amount: total,
          items: orderItems,
          timestamp: new Date(),
          status: 'pending',
          customerEmail: userData?.email,
          customerCollegeId: userData?.collegeId,
          collegeId: userData?.collegeCode || 'DEMO',
          paymentMethod: 'online',
        };

        // Add order to global state (for instant UI update)
        onAddOrder(newOrder);

        // Show success screen
        setOrderDetails({ orderId, tokenNo });
        setShowSuccess(true);
      } else {
        alert('Order creation failed. Please try again.');
      }
    } catch (error) {
      console.error('Payment failed:', error);
      alert('Payment failed. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleNewOrder = () => {
    setCart([]);
    setShowSuccess(false);
    setOrderDetails(null);
  };

  if (showSuccess && orderDetails) {
    return (
      <OrderSuccess
        orderId={orderDetails.orderId}
        tokenNo={orderDetails.tokenNo}
        total={total}
        onNewOrder={handleNewOrder}
        onBackToHome={onBack}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-green-600 text-white p-4 sticky top-0 z-10 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <button onClick={onBack}>
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div className="flex-1">
            <h1 className="text-xl">Place Order</h1>
            <p className="text-sm text-green-100">Select items from menu</p>
          </div>
          <div className="relative">
            <ShoppingCart className="w-6 h-6" />
            {cart.length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            )}
          </div>
        </div>
        {userData && (
          <div className="flex items-center gap-2 text-xs bg-green-700 bg-opacity-50 rounded px-2 py-1">
            <User className="w-3 h-3" />
            <span>{userData.email}</span>
            <span className="mx-1">•</span>
            <span>ID: {userData.collegeId}</span>
          </div>
        )}
      </div>

      {/* Menu Items */}
      <div className="p-4 pb-32">
        <div className="space-y-6">
          {['South Indian', 'Snacks', 'Main Course', 'Starters', 'Beverages'].map((category) => {
            const items = menuItems.filter((item) => item.category === category);
            if (items.length === 0) return null;

            return (
              <div key={category}>
                <h2 className="text-lg mb-3 text-gray-700">{category}</h2>
                <div className="space-y-2">
                  {items.map((item) => {
                    const cartItem = cart.find((c) => c.id === item.id);
                    return (
                      <Card key={item.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h3 className="mb-1">{item.name}</h3>
                            <p className="text-green-600">₹{item.price}</p>
                          </div>
                          {cartItem ? (
                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0"
                                onClick={() => updateQuantity(item.id, -1)}
                              >
                                <Minus className="w-4 h-4" />
                              </Button>
                              <span className="w-8 text-center">{cartItem.quantity}</span>
                              <Button
                                size="sm"
                                className="h-8 w-8 p-0 bg-green-600 hover:bg-green-700"
                                onClick={() => updateQuantity(item.id, 1)}
                              >
                                <Plus className="w-4 h-4" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => addToCart(item)}
                            >
                              Add
                            </Button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cart Footer */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t shadow-lg p-4">
          <div className="max-w-md mx-auto space-y-3">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-gray-600">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                </p>
                <p className="text-xl">Total: ₹{total}</p>
              </div>
              <Button
                className="bg-green-600 hover:bg-green-700 px-8"
                onClick={handlePayment}
                disabled={isProcessingPayment}
              >
                {isProcessingPayment ? 'Processing...' : 'Pay Now'}
              </Button>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-2">
              <p className="text-xs text-blue-800 text-center">
                💳 Demo Mode: Payment simulation active
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}