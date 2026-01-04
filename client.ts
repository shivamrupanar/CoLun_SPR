import { projectId, publicAnonKey } from '../../../utils/supabase/info';

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-d1975a47`;

const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${publicAnonKey}`,
};

// Customer API
export const customerAPI = {
  register: async (data: { studentCollegeId: string; email: string; password: string; name: string; collegeCode: string }) => {
    const response = await fetch(`${API_BASE}/customer/register`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  },

  login: async (data: { email: string; password: string; collegeCode: string }) => {
    const response = await fetch(`${API_BASE}/customer/login`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  },
};

// Cashier API
export const cashierAPI = {
  login: async (data: { email?: string; password?: string; pin?: string }) => {
    const response = await fetch(`${API_BASE}/cashier/login`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  },
};

// College API
export const collegeAPI = {
  getAll: async () => {
    const response = await fetch(`${API_BASE}/colleges`, {
      method: 'GET',
      headers,
    });
    return response.json();
  },
};

// Admin API
export const adminAPI = {
  login: async (data: { email: string; password: string }) => {
    try {
      const response = await fetch(`${API_BASE}/admin/login`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return { success: false, error: errorData.error || 'Login failed' };
      }
      
      return response.json();
    } catch (error) {
      console.error('Admin login API error:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  },

  addCollege: async (data: { code: string; name: string; razorpayKeyId?: string; razorpayKeySecret?: string }) => {
    try {
      const response = await fetch(`${API_BASE}/admin/colleges/add`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return { success: false, error: errorData.error || 'Failed to add college' };
      }
      
      return response.json();
    } catch (error) {
      console.error('Add college API error:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  },

  deleteCollege: async (collegeCode: string) => {
    try {
      const response = await fetch(`${API_BASE}/admin/colleges/${collegeCode}`, {
        method: 'DELETE',
        headers,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return { success: false, error: errorData.error || 'Failed to delete college' };
      }
      
      return response.json();
    } catch (error) {
      console.error('Delete college API error:', error);
      return { success: false, error: 'Network error. Please check your connection.' };
    }
  },

  getColleges: async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/colleges`, {
        method: 'GET',
        headers,
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return { colleges: [], error: errorData.error || 'Failed to fetch colleges' };
      }
      
      return response.json();
    } catch (error) {
      console.error('Get colleges API error:', error);
      return { colleges: [], error: 'Network error. Please check your connection.' };
    }
  },
};

// Order API
export const orderAPI = {
  create: async (data: {
    customerEmail?: string;
    customerCollegeId?: string;
    collegeCode?: string;
    items: any[];
    amount: number;
    paymentMethod?: string;
  }) => {
    const response = await fetch(`${API_BASE}/orders/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  },

  createManual: async (data: {
    items: any[];
    amount: number;
    customerName?: string;
  }) => {
    const response = await fetch(`${API_BASE}/orders/create-manual`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  },

  getAll: async () => {
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'GET',
      headers,
    });
    return response.json();
  },

  updateStatus: async (orderId: string, status: string) => {
    const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
      method: 'PUT',
      headers,
      body: JSON.stringify({ status }),
    });
    return response.json();
  },
};

// Menu API
export const menuAPI = {
  getAll: async () => {
    const response = await fetch(`${API_BASE}/menu`, {
      method: 'GET',
      headers,
    });
    return response.json();
  },

  update: async (itemId: string, updates: any) => {
    const response = await fetch(`${API_BASE}/menu/${itemId}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(updates),
    });
    return response.json();
  },

  add: async (data: { name: string; price: number; category: string }) => {
    const response = await fetch(`${API_BASE}/menu`, {
      method: 'POST',
      headers,
      body: JSON.stringify(data),
    });
    return response.json();
  },

  delete: async (itemId: string) => {
    const response = await fetch(`${API_BASE}/menu/${itemId}`, {
      method: 'DELETE',
      headers,
    });
    return response.json();
  },
};