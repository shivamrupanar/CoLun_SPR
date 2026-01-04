import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// ==================== HELPER FUNCTIONS ====================

// Generate unique token number for the day per college
async function getNextTokenNumber(collegeId: string): Promise<string> {
  const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const tokenKey = `token_counter:${collegeId}:${today}`;
  
  const currentToken = await kv.get(tokenKey);
  const nextNumber = currentToken ? parseInt(currentToken as string) + 1 : 1;
  
  await kv.set(tokenKey, nextNumber.toString());
  
  return String(nextNumber).padStart(3, '0');
}

// Generate unique order ID
function generateOrderId(collegeId: string): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const random = String(Math.floor(Math.random() * 900) + 100);
  return `ORD${collegeId.toUpperCase().slice(0, 3)}${date}-${random}`;
}

// Helper function to generate random reset code
function generateResetCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

// ==================== CUSTOMER ROUTES ====================

// Customer Registration
app.post("/make-server-d1975a47/customer/register", async (c) => {
  try {
    const { studentCollegeId, email, password, name, collegeCode } = await c.req.json();

    if (!studentCollegeId || !email || !password || !name || !collegeCode) {
      return c.json({ error: "All fields are required" }, 400);
    }

    // Verify college exists
    const collegeStr = await kv.get(`college:${collegeCode}`);
    if (!collegeStr) {
      return c.json({ error: "Invalid college code" }, 400);
    }

    const college = JSON.parse(collegeStr as string);

    // Check if user already exists
    const existingUser = await kv.get(`customer:${collegeCode}:${email}`);
    if (existingUser) {
      return c.json({ error: "User already exists with this email" }, 409);
    }

    // Check if student college ID is already used in this college
    const existingCollegeId = await kv.get(`customer_studentid:${collegeCode}:${studentCollegeId}`);
    if (existingCollegeId) {
      return c.json({ error: "Student ID already registered in this college" }, 409);
    }

    // Create user
    const user = {
      studentCollegeId,
      email,
      password, // In production, hash this with bcrypt
      name,
      collegeCode,
      collegeName: college.name,
      createdAt: new Date().toISOString(),
    };

    await kv.set(`customer:${collegeCode}:${email}`, JSON.stringify(user));
    await kv.set(`customer_studentid:${collegeCode}:${studentCollegeId}`, email);

    return c.json({ 
      success: true, 
      user: { 
        collegeId: studentCollegeId, 
        email, 
        name, 
        collegeName: college.name,
        collegeCode 
      } 
    });
  } catch (error) {
    console.error("Error during customer registration:", error);
    return c.json({ error: "Registration failed" }, 500);
  }
});

// Customer Login
app.post("/make-server-d1975a47/customer/login", async (c) => {
  try {
    const { email, password, collegeCode } = await c.req.json();

    if (!email || !password || !collegeCode) {
      return c.json({ error: "Email, password, and college code are required" }, 400);
    }

    const userStr = await kv.get(`customer:${collegeCode}:${email}`);
    if (!userStr) {
      return c.json({ error: "Invalid credentials" }, 401);
    }

    const user = JSON.parse(userStr as string);
    
    // In production, use bcrypt.compare
    if (user.password !== password) {
      return c.json({ error: "Invalid credentials" }, 401);
    }

    return c.json({ 
      success: true, 
      user: { 
        collegeId: user.studentCollegeId, 
        email: user.email, 
        name: user.name,
        collegeName: user.collegeName,
        collegeCode: user.collegeCode
      } 
    });
  } catch (error) {
    console.error("Error during customer login:", error);
    return c.json({ error: "Login failed" }, 500);
  }
});

// Customer Forgot Password
app.post("/make-server-d1975a47/customer/forgot-password", async (c) => {
  try {
    const { email, collegeCode } = await c.req.json();

    if (!email || !collegeCode) {
      return c.json({ error: "Email and college code are required" }, 400);
    }

    // Check if customer exists
    const customerStr = await kv.get(`customer:${collegeCode}:${email}`);
    if (!customerStr) {
      return c.json({ error: "Customer not found" }, 404);
    }

    // Generate reset code
    const resetCode = generateResetCode();
    const resetData = {
      email,
      collegeCode,
      code: resetCode,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 minutes
      createdAt: new Date().toISOString(),
    };

    // Store reset code
    await kv.set(`reset_code:customer:${email}:${collegeCode}`, JSON.stringify(resetData));

    console.log(`Password reset code generated for customer ${email}: ${resetCode}`);

    return c.json({ 
      success: true, 
      resetCode, // In production, send this via email
      message: "Reset code generated. In production, this would be sent via email." 
    });
  } catch (error) {
    console.error("Error in customer forgot password:", error);
    return c.json({ error: "Failed to process forgot password request" }, 500);
  }
});

// Customer Reset Password
app.post("/make-server-d1975a47/customer/reset-password", async (c) => {
  try {
    const { email, collegeCode, resetCode, newPassword } = await c.req.json();

    if (!email || !collegeCode || !resetCode || !newPassword) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: "Password must be at least 6 characters" }, 400);
    }

    // Verify reset code
    const resetDataStr = await kv.get(`reset_code:customer:${email}:${collegeCode}`);
    if (!resetDataStr) {
      return c.json({ error: "Invalid or expired reset code" }, 400);
    }

    const resetData = JSON.parse(resetDataStr as string);

    // Check if code matches
    if (resetData.code !== resetCode) {
      return c.json({ error: "Invalid reset code" }, 400);
    }

    // Check if expired
    if (new Date(resetData.expiresAt) < new Date()) {
      await kv.del(`reset_code:customer:${email}:${collegeCode}`);
      return c.json({ error: "Reset code has expired" }, 400);
    }

    // Update password
    const customerStr = await kv.get(`customer:${collegeCode}:${email}`);
    if (!customerStr) {
      return c.json({ error: "Customer not found" }, 404);
    }

    const customer = JSON.parse(customerStr as string);
    customer.password = newPassword; // In production, hash this
    customer.updatedAt = new Date().toISOString();

    await kv.set(`customer:${collegeCode}:${email}`, JSON.stringify(customer));

    // Delete reset code after successful reset
    await kv.del(`reset_code:customer:${email}:${collegeCode}`);

    console.log(`Password reset successful for customer ${email}`);

    return c.json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Error in customer reset password:", error);
    return c.json({ error: "Failed to reset password" }, 500);
  }
});

// Customer Change Password (after login)
app.post("/make-server-d1975a47/customer/change-password", async (c) => {
  try {
    const { email, collegeCode, currentPassword, newPassword } = await c.req.json();

    if (!email || !collegeCode || !currentPassword || !newPassword) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: "New password must be at least 6 characters" }, 400);
    }

    // Get customer
    const customerStr = await kv.get(`customer:${collegeCode}:${email}`);
    if (!customerStr) {
      return c.json({ error: "Customer not found" }, 404);
    }

    const customer = JSON.parse(customerStr as string);

    // Verify current password
    if (customer.password !== currentPassword) {
      return c.json({ error: "Current password is incorrect" }, 401);
    }

    // Update password
    customer.password = newPassword; // In production, hash this
    customer.updatedAt = new Date().toISOString();

    await kv.set(`customer:${collegeCode}:${email}`, JSON.stringify(customer));

    console.log(`Password changed successfully for customer ${email}`);

    return c.json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Error in customer change password:", error);
    return c.json({ error: "Failed to change password" }, 500);
  }
});

// ==================== CASHIER ROUTES ====================

// Cashier Login
app.post("/make-server-d1975a47/cashier/login", async (c) => {
  try {
    const { email, password, pin } = await c.req.json();

    if (pin) {
      // PIN-based login
      const cashierStr = await kv.get(`cashier_pin:${pin}`);
      if (!cashierStr) {
        return c.json({ error: "Invalid PIN" }, 401);
      }
      return c.json({ success: true });
    } else {
      // Email/Password login
      if (!email || !password) {
        return c.json({ error: "Email and password are required" }, 400);
      }

      const cashierStr = await kv.get(`cashier:${email}`);
      if (!cashierStr) {
        return c.json({ error: "Invalid credentials" }, 401);
      }

      const cashier = JSON.parse(cashierStr as string);
      if (cashier.password !== password) {
        return c.json({ error: "Invalid credentials" }, 401);
      }

      return c.json({ success: true });
    }
  } catch (error) {
    console.error("Error during cashier login:", error);
    return c.json({ error: "Login failed" }, 500);
  }
});

// Cashier Forgot Password
app.post("/make-server-d1975a47/cashier/forgot-password", async (c) => {
  try {
    const { email } = await c.req.json();

    if (!email) {
      return c.json({ error: "Email is required" }, 400);
    }

    // Check all colleges for this cashier email
    let foundCashier = null;
    let foundCollegeCode = null;

    const collegesStr = await kv.get('colleges:list') || '[]';
    const colleges = JSON.parse(collegesStr as string);

    for (const college of colleges) {
      const cashierStr = await kv.get(`cashier:${college.code}:${email}`);
      if (cashierStr) {
        foundCashier = JSON.parse(cashierStr as string);
        foundCollegeCode = college.code;
        break;
      }
    }

    // Also check old format (without college prefix)
    if (!foundCashier) {
      const cashierStr = await kv.get(`cashier:${email}`);
      if (cashierStr) {
        foundCashier = JSON.parse(cashierStr as string);
        foundCollegeCode = foundCashier.collegeCode || 'DEMO';
      }
    }

    if (!foundCashier) {
      return c.json({ error: "Cashier not found" }, 404);
    }

    // Generate reset code
    const resetCode = generateResetCode();
    const resetData = {
      email,
      collegeCode: foundCollegeCode,
      code: resetCode,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    await kv.set(`reset_code:cashier:${email}`, JSON.stringify(resetData));

    console.log(`Password reset code generated for cashier ${email}: ${resetCode}`);

    return c.json({ 
      success: true, 
      resetCode,
      message: "Reset code generated. In production, this would be sent via email." 
    });
  } catch (error) {
    console.error("Error in cashier forgot password:", error);
    return c.json({ error: "Failed to process forgot password request" }, 500);
  }
});

// Cashier Reset Password
app.post("/make-server-d1975a47/cashier/reset-password", async (c) => {
  try {
    const { email, resetCode, newPassword } = await c.req.json();

    if (!email || !resetCode || !newPassword) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: "Password must be at least 6 characters" }, 400);
    }

    // Verify reset code
    const resetDataStr = await kv.get(`reset_code:cashier:${email}`);
    if (!resetDataStr) {
      return c.json({ error: "Invalid or expired reset code" }, 400);
    }

    const resetData = JSON.parse(resetDataStr as string);

    if (resetData.code !== resetCode) {
      return c.json({ error: "Invalid reset code" }, 400);
    }

    if (new Date(resetData.expiresAt) < new Date()) {
      await kv.del(`reset_code:cashier:${email}`);
      return c.json({ error: "Reset code has expired" }, 400);
    }

    // Find and update cashier
    const collegeCode = resetData.collegeCode;
    let cashierKey = `cashier:${collegeCode}:${email}`;
    let cashierStr = await kv.get(cashierKey);

    // Try old format if not found
    if (!cashierStr) {
      cashierKey = `cashier:${email}`;
      cashierStr = await kv.get(cashierKey);
    }

    if (!cashierStr) {
      return c.json({ error: "Cashier not found" }, 404);
    }

    const cashier = JSON.parse(cashierStr as string);
    cashier.password = newPassword;
    cashier.updatedAt = new Date().toISOString();

    await kv.set(cashierKey, JSON.stringify(cashier));
    await kv.del(`reset_code:cashier:${email}`);

    console.log(`Password reset successful for cashier ${email}`);

    return c.json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Error in cashier reset password:", error);
    return c.json({ error: "Failed to reset password" }, 500);
  }
});

// Cashier Change Password
app.post("/make-server-d1975a47/cashier/change-password", async (c) => {
  try {
    const { email, currentPassword, newPassword, collegeCode } = await c.req.json();

    if (!email || !currentPassword || !newPassword) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: "New password must be at least 6 characters" }, 400);
    }

    // Try to find cashier
    let cashierKey = collegeCode ? `cashier:${collegeCode}:${email}` : `cashier:${email}`;
    let cashierStr = await kv.get(cashierKey);

    // Try alternate format
    if (!cashierStr && collegeCode) {
      cashierKey = `cashier:${email}`;
      cashierStr = await kv.get(cashierKey);
    } else if (!cashierStr) {
      // Search all colleges
      const collegesStr = await kv.get('colleges:list') || '[]';
      const colleges = JSON.parse(collegesStr as string);
      
      for (const college of colleges) {
        cashierKey = `cashier:${college.code}:${email}`;
        cashierStr = await kv.get(cashierKey);
        if (cashierStr) break;
      }
    }

    if (!cashierStr) {
      return c.json({ error: "Cashier not found" }, 404);
    }

    const cashier = JSON.parse(cashierStr as string);

    if (cashier.password !== currentPassword) {
      return c.json({ error: "Current password is incorrect" }, 401);
    }

    cashier.password = newPassword;
    cashier.updatedAt = new Date().toISOString();

    await kv.set(cashierKey, JSON.stringify(cashier));

    console.log(`Password changed successfully for cashier ${email}`);

    return c.json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Error in cashier change password:", error);
    return c.json({ error: "Failed to change password" }, 500);
  }
});

// ==================== ORDER ROUTES ====================

// Create Order (Customer)
app.post("/make-server-d1975a47/orders/create", async (c) => {
  try {
    const { customerEmail, customerCollegeId, collegeCode, items, amount, paymentMethod } = await c.req.json();

    if (!items || items.length === 0 || !amount || !collegeCode) {
      return c.json({ error: "Invalid order data" }, 400);
    }

    const orderId = generateOrderId(collegeCode);
    const tokenNo = await getNextTokenNumber(collegeCode);

    const order = {
      id: orderId,
      tokenNo,
      amount,
      items,
      timestamp: new Date().toISOString(),
      status: 'pending',
      customerEmail: customerEmail || null,
      customerCollegeId: customerCollegeId || null,
      collegeId: collegeCode,
      paymentMethod: paymentMethod || 'online',
      createdAt: new Date().toISOString(),
    };

    await kv.set(`order:${orderId}`, JSON.stringify(order));
    
    // Add to pending orders list
    const pendingOrders = await kv.get('orders:pending') || '[]';
    const pendingList = JSON.parse(pendingOrders as string);
    pendingList.push(orderId);
    await kv.set('orders:pending', JSON.stringify(pendingList));

    // Add to all orders list
    const allOrders = await kv.get('orders:all') || '[]';
    const allOrdersList = JSON.parse(allOrders as string);
    allOrdersList.push(orderId);
    await kv.set('orders:all', JSON.stringify(allOrdersList));

    return c.json({ 
      success: true, 
      order: { orderId, tokenNo, amount } 
    });
  } catch (error) {
    console.error("Error creating order:", error);
    return c.json({ error: "Failed to create order" }, 500);
  }
});

// Create Manual Cash Order (Cashier)
app.post("/make-server-d1975a47/orders/create-manual", async (c) => {
  try {
    const { items, amount, customerName } = await c.req.json();

    if (!items || items.length === 0 || !amount) {
      return c.json({ error: "Invalid order data" }, 400);
    }

    const orderId = generateOrderId('COL000'); // Default college ID for manual orders
    const tokenNo = await getNextTokenNumber('COL000');

    const order = {
      id: orderId,
      tokenNo,
      amount,
      items,
      timestamp: new Date().toISOString(),
      status: 'pending',
      customerName: customerName || 'Walk-in Customer',
      paymentMethod: 'cash',
      createdAt: new Date().toISOString(),
    };

    await kv.set(`order:${orderId}`, JSON.stringify(order));
    
    // Add to pending orders list
    const pendingOrders = await kv.get('orders:pending') || '[]';
    const pendingList = JSON.parse(pendingOrders as string);
    pendingList.push(orderId);
    await kv.set('orders:pending', JSON.stringify(pendingList));

    // Add to all orders list
    const allOrders = await kv.get('orders:all') || '[]';
    const allOrdersList = JSON.parse(allOrders as string);
    allOrdersList.push(orderId);
    await kv.set('orders:all', JSON.stringify(allOrdersList));

    return c.json({ 
      success: true, 
      order: { orderId, tokenNo, amount } 
    });
  } catch (error) {
    console.error("Error creating manual order:", error);
    return c.json({ error: "Failed to create manual order" }, 500);
  }
});

// Get All Orders
app.get("/make-server-d1975a47/orders", async (c) => {
  try {
    const allOrdersStr = await kv.get('orders:all') || '[]';
    const allOrderIds = JSON.parse(allOrdersStr as string);

    const orders = [];
    for (const orderId of allOrderIds) {
      const orderStr = await kv.get(`order:${orderId}`);
      if (orderStr) {
        orders.push(JSON.parse(orderStr as string));
      }
    }

    // Sort by timestamp descending
    orders.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return c.json({ orders });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return c.json({ error: "Failed to fetch orders" }, 500);
  }
});

// Update Order Status
app.put("/make-server-d1975a47/orders/:orderId/status", async (c) => {
  try {
    const { orderId } = c.req.param();
    const { status } = await c.req.json();

    if (!['pending', 'served', 'cancelled'].includes(status)) {
      return c.json({ error: "Invalid status" }, 400);
    }

    const orderStr = await kv.get(`order:${orderId}`);
    if (!orderStr) {
      return c.json({ error: "Order not found" }, 404);
    }

    const order = JSON.parse(orderStr as string);
    order.status = status;
    order.updatedAt = new Date().toISOString();

    await kv.set(`order:${orderId}`, JSON.stringify(order));

    // Update pending list if status changed
    if (status !== 'pending') {
      const pendingOrders = await kv.get('orders:pending') || '[]';
      const pendingList = JSON.parse(pendingOrders as string);
      const updatedPending = pendingList.filter((id: string) => id !== orderId);
      await kv.set('orders:pending', JSON.stringify(updatedPending));
    }

    return c.json({ success: true, order });
  } catch (error) {
    console.error("Error updating order status:", error);
    return c.json({ error: "Failed to update order status" }, 500);
  }
});

// ==================== COLLEGE ROUTES ====================

// Get all colleges
app.get("/make-server-d1975a47/colleges", async (c) => {
  try {
    const collegesStr = await kv.get('colleges:list') || '[]';
    const colleges = JSON.parse(collegesStr as string);
    return c.json({ colleges });
  } catch (error) {
    console.error("Error fetching colleges:", error);
    return c.json({ error: "Failed to fetch colleges" }, 500);
  }
});

// ==================== ADMIN ROUTES ====================

// Admin Login
app.post("/make-server-d1975a47/admin/login", async (c) => {
  console.log('Admin login endpoint hit');
  try {
    const body = await c.req.json();
    console.log('Admin login request body:', { email: body.email, hasPassword: !!body.password });
    const { email, password } = body;

    if (!email || !password) {
      console.log('Missing email or password');
      return c.json({ error: "Email and password are required" }, 400);
    }

    // Check admin credentials
    const adminStr = await kv.get(`admin:${email}`);
    console.log('Admin lookup result:', { email, found: !!adminStr });
    
    if (!adminStr) {
      console.log('Admin not found for email:', email);
      return c.json({ error: "Invalid admin credentials" }, 401);
    }

    const admin = JSON.parse(adminStr as string);

    if (admin.password !== password) {
      console.log('Invalid password for admin:', email);
      return c.json({ error: "Invalid admin credentials" }, 401);
    }

    console.log('Admin login successful:', email);
    return c.json({ success: true, admin: { email: admin.email, name: admin.name } });
  } catch (error) {
    console.error("Error during admin login:", error);
    return c.json({ error: "Login failed" }, 500);
  }
});

// Get all colleges (admin view with payment details)
app.get("/make-server-d1975a47/admin/colleges", async (c) => {
  try {
    const collegesStr = await kv.get('colleges:list') || '[]';
    const colleges = JSON.parse(collegesStr as string);
    
    // Fetch detailed info for each college including payment credentials
    const detailedColleges = await Promise.all(
      colleges.map(async (college: any) => {
        const collegeStr = await kv.get(`college:${college.code}`);
        if (collegeStr) {
          return JSON.parse(collegeStr as string);
        }
        return college;
      })
    );
    
    return c.json({ colleges: detailedColleges });
  } catch (error) {
    console.error("Error fetching colleges:", error);
    return c.json({ error: "Failed to fetch colleges" }, 500);
  }
});

// Add new college
app.post("/make-server-d1975a47/admin/colleges/add", async (c) => {
  try {
    const { code, name, razorpayKeyId, razorpayKeySecret } = await c.req.json();

    if (!code || !name) {
      return c.json({ error: "College code and name are required" }, 400);
    }

    // Check if college already exists
    const existingCollege = await kv.get(`college:${code}`);
    if (existingCollege) {
      return c.json({ error: "College with this code already exists" }, 409);
    }

    const college = {
      id: code,
      code,
      name,
      razorpayKeyId: razorpayKeyId || '',
      razorpayKeySecret: razorpayKeySecret || '',
      createdAt: new Date().toISOString(),
    };

    // Save college details
    await kv.set(`college:${code}`, JSON.stringify(college));

    // Add to colleges list
    const collegesStr = await kv.get('colleges:list') || '[]';
    const colleges = JSON.parse(collegesStr as string);
    colleges.push({ id: code, code, name });
    await kv.set('colleges:list', JSON.stringify(colleges));

    return c.json({ success: true, college });
  } catch (error) {
    console.error("Error adding college:", error);
    return c.json({ error: "Failed to add college" }, 500);
  }
});

// Delete college
app.delete("/make-server-d1975a47/admin/colleges/:code", async (c) => {
  try {
    const code = c.req.param('code');

    // Cannot delete if it's the last college or DEMO
    if (code === 'DEMO') {
      return c.json({ error: "Cannot delete the DEMO college" }, 400);
    }

    // Remove from colleges list
    const collegesStr = await kv.get('colleges:list') || '[]';
    const colleges = JSON.parse(collegesStr as string);
    const updatedColleges = colleges.filter((c: any) => c.code !== code);
    
    if (updatedColleges.length === colleges.length) {
      return c.json({ error: "College not found" }, 404);
    }

    await kv.set('colleges:list', JSON.stringify(updatedColleges));
    await kv.del(`college:${code}`);

    // Note: In production, you'd also want to handle cleanup of college-specific data
    // (customers, orders, etc.) or prevent deletion if data exists

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting college:", error);
    return c.json({ error: "Failed to delete college" }, 500);
  }
});

// Get payment credentials for a specific college
app.get("/make-server-d1975a47/colleges/:code/payment", async (c) => {
  try {
    const code = c.req.param('code');
    const collegeStr = await kv.get(`college:${code}`);
    
    if (!collegeStr) {
      return c.json({ error: "College not found" }, 404);
    }

    const college = JSON.parse(collegeStr as string);
    
    return c.json({ 
      razorpayKeyId: college.razorpayKeyId || '',
      collegeName: college.name
    });
  } catch (error) {
    console.error("Error fetching payment credentials:", error);
    return c.json({ error: "Failed to fetch payment credentials" }, 500);
  }
});

// Admin Forgot Password
app.post("/make-server-d1975a47/admin/forgot-password", async (c) => {
  try {
    const { email } = await c.req.json();

    if (!email) {
      return c.json({ error: "Email is required" }, 400);
    }

    const adminStr = await kv.get(`admin:${email}`);
    if (!adminStr) {
      return c.json({ error: "Admin not found" }, 404);
    }

    const resetCode = generateResetCode();
    const resetData = {
      email,
      code: resetCode,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };

    await kv.set(`reset_code:admin:${email}`, JSON.stringify(resetData));

    console.log(`Password reset code generated for admin ${email}: ${resetCode}`);

    return c.json({ 
      success: true, 
      resetCode,
      message: "Reset code generated. In production, this would be sent via email." 
    });
  } catch (error) {
    console.error("Error in admin forgot password:", error);
    return c.json({ error: "Failed to process forgot password request" }, 500);
  }
});

// Admin Reset Password
app.post("/make-server-d1975a47/admin/reset-password", async (c) => {
  try {
    const { email, resetCode, newPassword } = await c.req.json();

    if (!email || !resetCode || !newPassword) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: "Password must be at least 6 characters" }, 400);
    }

    const resetDataStr = await kv.get(`reset_code:admin:${email}`);
    if (!resetDataStr) {
      return c.json({ error: "Invalid or expired reset code" }, 400);
    }

    const resetData = JSON.parse(resetDataStr as string);

    if (resetData.code !== resetCode) {
      return c.json({ error: "Invalid reset code" }, 400);
    }

    if (new Date(resetData.expiresAt) < new Date()) {
      await kv.del(`reset_code:admin:${email}`);
      return c.json({ error: "Reset code has expired" }, 400);
    }

    const adminStr = await kv.get(`admin:${email}`);
    if (!adminStr) {
      return c.json({ error: "Admin not found" }, 404);
    }

    const admin = JSON.parse(adminStr as string);
    admin.password = newPassword;
    admin.updatedAt = new Date().toISOString();

    await kv.set(`admin:${email}`, JSON.stringify(admin));
    await kv.del(`reset_code:admin:${email}`);

    console.log(`Password reset successful for admin ${email}`);

    return c.json({ success: true, message: "Password reset successfully" });
  } catch (error) {
    console.error("Error in admin reset password:", error);
    return c.json({ error: "Failed to reset password" }, 500);
  }
});

// Admin Change Password
app.post("/make-server-d1975a47/admin/change-password", async (c) => {
  try {
    const { email, currentPassword, newPassword } = await c.req.json();

    if (!email || !currentPassword || !newPassword) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (newPassword.length < 6) {
      return c.json({ error: "New password must be at least 6 characters" }, 400);
    }

    const adminStr = await kv.get(`admin:${email}`);
    if (!adminStr) {
      return c.json({ error: "Admin not found" }, 404);
    }

    const admin = JSON.parse(adminStr as string);

    if (admin.password !== currentPassword) {
      return c.json({ error: "Current password is incorrect" }, 401);
    }

    admin.password = newPassword;
    admin.updatedAt = new Date().toISOString();

    await kv.set(`admin:${email}`, JSON.stringify(admin));

    console.log(`Password changed successfully for admin ${email}`);

    return c.json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    console.error("Error in admin change password:", error);
    return c.json({ error: "Failed to change password" }, 500);
  }
});

// Get all cashiers (admin only)
app.get("/make-server-d1975a47/admin/cashiers", async (c) => {
  try {
    const cashiers = [];

    // Get all colleges
    const collegesStr = await kv.get('colleges:list') || '[]';
    const colleges = JSON.parse(collegesStr as string);

    // Create a map for quick college name lookup
    const collegeMap = new Map();
    for (const college of colleges) {
      const collegeStr = await kv.get(`college:${college.code}`);
      if (collegeStr) {
        const collegeData = JSON.parse(collegeStr as string);
        collegeMap.set(college.code, collegeData.name);
      }
    }

    // Get all cashiers by searching with prefix
    const allKeys = await kv.getByPrefix('cashier:');
    
    for (const key of allKeys) {
      const cashierStr = await kv.get(key);
      if (cashierStr) {
        const cashier = JSON.parse(cashierStr as string);
        cashiers.push({
          id: key,
          email: cashier.email,
          name: cashier.name,
          pin: cashier.pin || 'N/A',
          collegeCode: cashier.collegeCode,
          collegeName: collegeMap.get(cashier.collegeCode) || cashier.collegeCode,
          createdAt: cashier.createdAt,
        });
      }
    }

    return c.json({ cashiers });
  } catch (error) {
    console.error("Error fetching cashiers:", error);
    return c.json({ error: "Failed to fetch cashiers" }, 500);
  }
});

// Add new cashier (admin only)
app.post("/make-server-d1975a47/admin/cashiers/add", async (c) => {
  try {
    const { email, password, name, pin, collegeCode } = await c.req.json();

    if (!email || !password || !name || !pin || !collegeCode) {
      return c.json({ error: "All fields are required" }, 400);
    }

    if (pin.length !== 4 || !/^\d{4}$/.test(pin)) {
      return c.json({ error: "PIN must be exactly 4 digits" }, 400);
    }

    // Verify college exists
    const collegeStr = await kv.get(`college:${collegeCode}`);
    if (!collegeStr) {
      return c.json({ error: "Invalid college code" }, 400);
    }

    // Check if cashier already exists
    const existingCashier = await kv.get(`cashier:${collegeCode}:${email}`);
    if (existingCashier) {
      return c.json({ error: "Cashier with this email already exists in this college" }, 409);
    }

    // Check if PIN is already used in this college
    const existingPin = await kv.get(`cashier_pin:${collegeCode}:${pin}`);
    if (existingPin) {
      return c.json({ error: "This PIN is already in use for this college" }, 409);
    }

    const cashier = {
      email,
      password, // In production, hash this
      name,
      pin,
      collegeCode,
      createdAt: new Date().toISOString(),
    };

    // Save cashier with college-specific key
    await kv.set(`cashier:${collegeCode}:${email}`, JSON.stringify(cashier));
    
    // Save PIN lookup
    await kv.set(`cashier_pin:${collegeCode}:${pin}`, JSON.stringify({
      email,
      collegeCode,
      name,
    }));

    console.log(`Cashier added: ${email} to college ${collegeCode}`);

    return c.json({ 
      success: true, 
      cashier: { email, name, pin, collegeCode } 
    });
  } catch (error) {
    console.error("Error adding cashier:", error);
    return c.json({ error: "Failed to add cashier" }, 500);
  }
});

// Delete cashier (admin only)
app.delete("/make-server-d1975a47/admin/cashiers/:email", async (c) => {
  try {
    const email = c.req.param('email');
    const collegeCode = c.req.query('collegeCode');

    if (!collegeCode) {
      return c.json({ error: "College code is required" }, 400);
    }

    const cashierKey = `cashier:${collegeCode}:${email}`;
    const cashierStr = await kv.get(cashierKey);

    if (!cashierStr) {
      return c.json({ error: "Cashier not found" }, 404);
    }

    const cashier = JSON.parse(cashierStr as string);

    // Delete cashier
    await kv.del(cashierKey);

    // Delete PIN lookup if exists
    if (cashier.pin) {
      await kv.del(`cashier_pin:${collegeCode}:${cashier.pin}`);
    }

    console.log(`Cashier deleted: ${email} from college ${collegeCode}`);

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting cashier:", error);
    return c.json({ error: "Failed to delete cashier" }, 500);
  }
});

// ==================== MENU ROUTES ====================

// Get Menu
app.get("/make-server-d1975a47/menu", async (c) => {
  try {
    const menuStr = await kv.get('menu:items');
    
    if (!menuStr) {
      // Initialize with default menu
      const defaultMenu = [
        { id: '1', name: 'Masala Dosa', price: 80, category: 'South Indian', available: true },
        { id: '2', name: 'Idli Sambar', price: 60, category: 'South Indian', available: true },
        { id: '3', name: 'Vada Pav', price: 30, category: 'Snacks', available: true },
        { id: '4', name: 'Pav Bhaji', price: 100, category: 'Main Course', available: true },
        { id: '5', name: 'Paneer Tikka', price: 180, category: 'Starters', available: true },
        { id: '6', name: 'Biryani', price: 220, category: 'Main Course', available: true },
        { id: '7', name: 'Chai', price: 20, category: 'Beverages', available: true },
        { id: '8', name: 'Coffee', price: 30, category: 'Beverages', available: true },
      ];
      await kv.set('menu:items', JSON.stringify(defaultMenu));
      return c.json({ menu: defaultMenu });
    }

    const menu = JSON.parse(menuStr as string);
    return c.json({ menu });
  } catch (error) {
    console.error("Error fetching menu:", error);
    return c.json({ error: "Failed to fetch menu" }, 500);
  }
});

// Update Menu Item
app.put("/make-server-d1975a47/menu/:itemId", async (c) => {
  try {
    const { itemId } = c.req.param();
    const updates = await c.req.json();

    const menuStr = await kv.get('menu:items');
    if (!menuStr) {
      return c.json({ error: "Menu not found" }, 404);
    }

    const menu = JSON.parse(menuStr as string);
    const itemIndex = menu.findIndex((item: any) => item.id === itemId);

    if (itemIndex === -1) {
      return c.json({ error: "Menu item not found" }, 404);
    }

    menu[itemIndex] = { ...menu[itemIndex], ...updates };
    await kv.set('menu:items', JSON.stringify(menu));

    return c.json({ success: true, item: menu[itemIndex] });
  } catch (error) {
    console.error("Error updating menu item:", error);
    return c.json({ error: "Failed to update menu item" }, 500);
  }
});

// Add Menu Item
app.post("/make-server-d1975a47/menu", async (c) => {
  try {
    const { name, price, category } = await c.req.json();

    if (!name || !price || !category) {
      return c.json({ error: "Name, price, and category are required" }, 400);
    }

    const menuStr = await kv.get('menu:items') || '[]';
    const menu = JSON.parse(menuStr as string);

    const newItem = {
      id: String(Date.now()),
      name,
      price,
      category,
      available: true,
    };

    menu.push(newItem);
    await kv.set('menu:items', JSON.stringify(menu));

    return c.json({ success: true, item: newItem });
  } catch (error) {
    console.error("Error adding menu item:", error);
    return c.json({ error: "Failed to add menu item" }, 500);
  }
});

// Delete Menu Item
app.delete("/make-server-d1975a47/menu/:itemId", async (c) => {
  try {
    const { itemId } = c.req.param();

    const menuStr = await kv.get('menu:items');
    if (!menuStr) {
      return c.json({ error: "Menu not found" }, 404);
    }

    const menu = JSON.parse(menuStr as string);
    const filteredMenu = menu.filter((item: any) => item.id !== itemId);

    if (filteredMenu.length === menu.length) {
      return c.json({ error: "Menu item not found" }, 404);
    }

    await kv.set('menu:items', JSON.stringify(filteredMenu));

    return c.json({ success: true });
  } catch (error) {
    console.error("Error deleting menu item:", error);
    return c.json({ error: "Failed to delete menu item" }, 500);
  }
});

// ==================== INITIALIZE DATA ====================

// Initialize default cashier accounts
async function initializeDefaultData() {
  try {
    // Create demo colleges
    const demoColleges = [
      { id: 'DEMO', name: 'Demo College', code: 'DEMO' },
      { id: 'MIT', name: 'MIT College', code: 'MIT' },
      { id: 'HARV', name: 'Harvard University', code: 'HARV' },
    ];

    const existingColleges = await kv.get('colleges:list');
    if (!existingColleges) {
      await kv.set('colleges:list', JSON.stringify(demoColleges));
      for (const college of demoColleges) {
        await kv.set(`college:${college.code}`, JSON.stringify(college));
      }
      console.log('Demo colleges created');
    }

    // Create default cashier with email/password
    const defaultCashier = {
      email: 'cashier@colun.edu',
      password: 'cashier123',
      name: 'Default Cashier',
      collegeCode: 'DEMO',
    };
    
    const existingCashier = await kv.get('cashier:cashier@colun.edu');
    if (!existingCashier) {
      await kv.set('cashier:cashier@colun.edu', JSON.stringify(defaultCashier));
      console.log('Default cashier created: cashier@colun.edu / cashier123');
    }

    // Create default PIN cashier
    const existingPinCashier = await kv.get('cashier_pin:1234');
    if (!existingPinCashier) {
      await kv.set('cashier_pin:1234', JSON.stringify({ pin: '1234', name: 'PIN Cashier', collegeCode: 'DEMO' }));
      console.log('Default PIN cashier created: PIN 1234');
    }

    // Create default customer account for demo
    const defaultCustomer = {
      studentCollegeId: 'STU001',
      email: 'student@college.edu',
      password: 'student123',
      name: 'Demo Student',
      collegeCode: 'DEMO',
      collegeName: 'Demo College',
      createdAt: new Date().toISOString(),
    };

    const existingCustomer = await kv.get('customer:DEMO:student@college.edu');
    if (!existingCustomer) {
      await kv.set('customer:DEMO:student@college.edu', JSON.stringify(defaultCustomer));
      await kv.set('customer_studentid:DEMO:STU001', 'student@college.edu');
      console.log('Default customer created: student@college.edu / student123 (College: DEMO, ID: STU001)');
    }

    // Create default admin account
    const defaultAdmin = {
      email: 'admin@colun.edu',
      password: 'admin123',
      name: 'System Administrator',
      createdAt: new Date().toISOString(),
    };

    const existingAdmin = await kv.get('admin:admin@colun.edu');
    if (!existingAdmin) {
      await kv.set('admin:admin@colun.edu', JSON.stringify(defaultAdmin));
      console.log('Default admin created: admin@colun.edu / admin123');
    }
  } catch (error) {
    console.error('Error initializing default data:', error);
  }
}

// Initialize on server start
initializeDefaultData();

// Health check endpoint
app.get("/make-server-d1975a47/health", (c) => {
  return c.json({ status: "ok", service: "CoLun Backend" });
});

Deno.serve(app.fetch);