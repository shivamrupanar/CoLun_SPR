export interface Order {
  id: string;
  tokenNo: string;
  amount: number;
  items: OrderItem[];
  timestamp: Date | string;
  status: 'pending' | 'served' | 'cancelled';
  customerEmail?: string;
  customerCollegeId?: string;
  customerName?: string;
  paymentMethod?: 'online' | 'cash';
  collegeId: string; // College identifier for data isolation
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface UserData {
  collegeId: string;
  email: string;
  name?: string;
  collegeName?: string; // Display name of the college
  collegeCode?: string; // College code for API calls
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  available: boolean;
  collegeId?: string; // Optional for now, will filter menu by college
}

export interface College {
  id: string;
  name: string;
  code: string; // Short code like "MIT", "HARVARD", etc.
  razorpayKeyId?: string; // College-specific Razorpay key
  razorpayKeySecret?: string; // College-specific Razorpay secret
  createdAt?: string;
}