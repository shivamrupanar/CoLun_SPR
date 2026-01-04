import { ShoppingCart, UserCheck } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { ImageWithFallback } from './figma/ImageWithFallback';

interface LoginSelectionProps {
  onSelectRole: (role: 'customer' | 'cashier') => void;
}

export function LoginSelection({ onSelectRole }: LoginSelectionProps) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="w-full max-w-md space-y-6">
        {/* Hero Image */}
        <div className="relative overflow-hidden rounded-2xl shadow-lg">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1744168222850-85b5e5e9aa24?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjb2xsZWdlJTIwY2FmZXRlcmlhJTIwZm9vZCUyMHNlcnZpY2V8ZW58MXx8fHwxNzY2OTA3MzA4fDA&ixlib=rb-4.1.0&q=80&w=1080"
            alt="College Cafeteria"
            className="w-full h-48 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end">
            <div className="p-6 text-white">
              <h1 className="text-3xl mb-1">CoLun</h1>
              <p className="text-sm text-gray-200">College Canteen Token System</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => onSelectRole('customer')}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <ShoppingCart className="w-8 h-8 text-green-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl mb-1">Customer</h2>
                <p className="text-sm text-gray-600">Place order & make payment</p>
              </div>
            </div>
            <Button className="w-full mt-4 bg-green-600 hover:bg-green-700" onClick={() => onSelectRole('customer')}>
              Start Ordering
            </Button>
          </Card>

          <Card className="p-6 hover:shadow-lg transition-shadow cursor-pointer" onClick={() => onSelectRole('cashier')}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
                <UserCheck className="w-8 h-8 text-blue-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl mb-1">Cashier</h2>
                <p className="text-sm text-gray-600">Manage orders & tokens</p>
              </div>
            </div>
            <Button className="w-full mt-4 bg-blue-600 hover:bg-blue-700" onClick={() => onSelectRole('cashier')}>
              Cashier Login
            </Button>
          </Card>
        </div>

        <div className="text-center text-sm text-gray-500 space-y-1">
          <p>Mobile-friendly • Works on all devices</p>
          <p className="text-xs">🔐 Secure • Real-time sync • Daily token reset</p>
        </div>
      </div>
    </div>
  );
}