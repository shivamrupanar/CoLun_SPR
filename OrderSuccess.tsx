import { CheckCircle2, Home } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface OrderSuccessProps {
  orderId: string;
  tokenNo: string;
  total: number;
  onNewOrder: () => void;
  onBackToHome: () => void;
}

export function OrderSuccess({ orderId, tokenNo, total, onNewOrder, onBackToHome }: OrderSuccessProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md p-8 text-center space-y-6">
        <div className="flex justify-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-12 h-12 text-green-600" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl text-green-600">Payment Successful!</h1>
          <p className="text-gray-600">Your order has been placed</p>
        </div>

        <div className="bg-gray-50 rounded-lg p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-sm text-gray-600">Order ID</p>
            <p className="text-lg">{orderId}</p>
          </div>

          <div className="border-t pt-4">
            <p className="text-sm text-gray-600 mb-2">Your Token Number</p>
            <div className="bg-white border-4 border-green-600 rounded-lg p-6">
              <p className="text-5xl text-green-600">{tokenNo}</p>
            </div>
          </div>

          <div className="border-t pt-4">
            <p className="text-sm text-gray-600">Amount Paid</p>
            <p className="text-2xl text-green-600">₹{total}</p>
          </div>
        </div>

        <div className="space-y-2 pt-4">
          <p className="text-sm text-gray-600">
            Please wait for your token to be called
          </p>
          <p className="text-xs text-gray-500">
            Keep this screen for reference
          </p>
        </div>

        <div className="flex gap-2 pt-4">
          <Button
            variant="outline"
            className="flex-1"
            onClick={onBackToHome}
          >
            <Home className="w-4 h-4 mr-2" />
            Home
          </Button>
          <Button
            className="flex-1 bg-green-600 hover:bg-green-700"
            onClick={onNewOrder}
          >
            New Order
          </Button>
        </div>
      </Card>
    </div>
  );
}
