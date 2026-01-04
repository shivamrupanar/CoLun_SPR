import { useState, useEffect } from 'react';
import { X, Minus, Plus } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { MenuItem, OrderItem } from '../types';
import { menuAPI, orderAPI } from '../api/client';

interface ManualOrderEntryProps {
  onClose: () => void;
  onSuccess: (orderId: string, tokenNo: string) => void;
}

interface CartItem extends MenuItem {
  quantity: number;
}

export function ManualOrderEntry({ onClose, onSuccess }: ManualOrderEntryProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const response = await menuAPI.getAll();
        if (response.menu) {
          setMenuItems(response.menu.filter((item: MenuItem) => item.available));
        }
      } catch (error) {
        console.error('Error fetching menu:', error);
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Please add items to the cart');
      return;
    }

    setLoading(true);

    try {
      const orderItems: OrderItem[] = cart.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      }));

      const response = await orderAPI.createManual({
        items: orderItems,
        amount: total,
        customerName: customerName || 'Walk-in Customer',
      });

      if (response.success && response.order) {
        onSuccess(response.order.orderId, response.order.tokenNo);
        onClose();
      } else {
        alert('Failed to create order: ' + (response.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error creating manual order:', error);
      alert('Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between">
          <h2 className="text-xl">Manual Cash Order</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="customerName">Customer Name (Optional)</Label>
            <Input
              id="customerName"
              type="text"
              placeholder="Walk-in Customer"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <h3 className="font-medium">Select Items</h3>
            {['South Indian', 'Snacks', 'Main Course', 'Starters', 'Beverages'].map((category) => {
              const items = menuItems.filter((item) => item.category === category);
              if (items.length === 0) return null;

              return (
                <div key={category}>
                  <p className="text-sm text-gray-600 mb-2">{category}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {items.map((item) => {
                      const cartItem = cart.find((c) => c.id === item.id);
                      return (
                        <div key={item.id} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex-1">
                            <p className="text-sm">{item.name}</p>
                            <p className="text-xs text-green-600">₹{item.price}</p>
                          </div>
                          {cartItem ? (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-7 w-7 p-0"
                                onClick={() => updateQuantity(item.id, -1)}
                              >
                                <Minus className="w-3 h-3" />
                              </Button>
                              <span className="w-6 text-center text-sm">{cartItem.quantity}</span>
                              <Button
                                type="button"
                                size="sm"
                                className="h-7 w-7 p-0 bg-blue-600 hover:bg-blue-700"
                                onClick={() => updateQuantity(item.id, 1)}
                              >
                                <Plus className="w-3 h-3" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              className="bg-blue-600 hover:bg-blue-700 h-7 text-xs"
                              onClick={() => addToCart(item)}
                            >
                              Add
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {cart.length > 0 && (
            <div className="border-t pt-4">
              <h3 className="font-medium mb-2">Order Summary</h3>
              <div className="space-y-1 mb-3">
                {cart.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span>
                      {item.quantity}x {item.name}
                    </span>
                    <span>₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between font-medium text-lg border-t pt-2">
                <span>Total</span>
                <span>₹{total}</span>
              </div>
            </div>
          )}

          <div className="flex gap-2 sticky bottom-0 bg-white pt-4 border-t">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700"
              disabled={loading || cart.length === 0}
            >
              {loading ? 'Creating...' : `Create Order - ₹${total}`}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
