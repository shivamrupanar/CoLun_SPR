import { useState, useEffect } from 'react';
import { ArrowLeft, Mail, Lock, IdCard, User as UserIcon, Building2 } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { ForgotPassword } from './ForgotPassword';
import { UserData, College } from '../types';
import { customerAPI, collegeAPI } from '../api/client';

interface CustomerLoginProps {
  onLogin: (userData: UserData) => void;
  onBack: () => void;
}

export function CustomerLogin({ onLogin, onBack }: CustomerLoginProps) {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginCollegeCode, setLoginCollegeCode] = useState('DEMO');
  
  // Register state
  const [registerStudentId, setRegisterStudentId] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [registerCollegeCode, setRegisterCollegeCode] = useState('DEMO');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [colleges, setColleges] = useState<College[]>([]);
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Fetch colleges
  useEffect(() => {
    const fetchColleges = async () => {
      try {
        const response = await collegeAPI.getAll();
        if (response.colleges) {
          setColleges(response.colleges);
        }
      } catch (error) {
        console.error('Error fetching colleges:', error);
      }
    };

    fetchColleges();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await customerAPI.login({
        email: loginEmail,
        password: loginPassword,
        collegeCode: loginCollegeCode,
      });

      if (response.success && response.user) {
        onLogin(response.user);
      } else {
        setError(response.error || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Validation
    if (!registerStudentId || !registerEmail || !registerPassword || !registerName) {
      setError('Please fill all fields');
      return;
    }
    
    if (registerPassword !== registerConfirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    if (registerPassword.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    
    setLoading(true);

    try {
      const response = await customerAPI.register({
        studentCollegeId: registerStudentId,
        email: registerEmail,
        password: registerPassword,
        name: registerName,
        collegeCode: registerCollegeCode,
      });

      if (response.success && response.user) {
        onLogin(response.user);
      } else {
        setError(response.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-green-50 to-emerald-100">
      <Card className="w-full max-w-md p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <IdCard className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <h1 className="text-2xl">CoLun</h1>
              <p className="text-sm text-gray-600">Login or register to order</p>
            </div>
          </div>
          <button onClick={onBack} className="text-gray-500 hover:text-gray-700">
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        <Tabs defaultValue="login" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Register</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="login-email"
                    type="email"
                    placeholder="student@college.edu"
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="login-password"
                    type="password"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="login-college-code">College Code</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="login-college-code"
                    type="text"
                    placeholder="e.g., DEMO"
                    value={loginCollegeCode}
                    onChange={(e) => {
                      setLoginCollegeCode(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-xs text-green-800">
                  <strong>Demo Login:</strong><br />
                  Email: student@college.edu<br />
                  Password: student123<br />
                  College Code: DEMO
                </p>
              </div>

              <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
                Login
              </Button>

              <div className="text-center">
                <button
                  type="button"
                  className="text-sm text-gray-600 hover:text-gray-800"
                  onClick={() => setShowForgotPassword(true)}
                >
                  Forgot password?
                </button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="register">
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="register-name">Full Name</Label>
                <div className="relative">
                  <UserIcon className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="register-name"
                    type="text"
                    placeholder="Your full name"
                    value={registerName}
                    onChange={(e) => {
                      setRegisterName(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-student-id">Student ID</Label>
                <div className="relative">
                  <IdCard className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="register-student-id"
                    type="text"
                    placeholder="e.g., COL2024001"
                    value={registerStudentId}
                    onChange={(e) => {
                      setRegisterStudentId(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-email">College Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="register-email"
                    type="email"
                    placeholder="student@college.edu"
                    value={registerEmail}
                    onChange={(e) => {
                      setRegisterEmail(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="register-password"
                    type="password"
                    placeholder="At least 6 characters"
                    value={registerPassword}
                    onChange={(e) => {
                      setRegisterPassword(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-confirm-password">Confirm Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="register-confirm-password"
                    type="password"
                    placeholder="Re-enter password"
                    value={registerConfirmPassword}
                    onChange={(e) => {
                      setRegisterConfirmPassword(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="register-college-code">College Code</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="register-college-code"
                    type="text"
                    placeholder="e.g., DEMO"
                    value={registerCollegeCode}
                    onChange={(e) => {
                      setRegisterCollegeCode(e.target.value);
                      setError('');
                    }}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {error && <p className="text-sm text-red-600">{error}</p>}

              <Button type="submit" className="w-full bg-green-600 hover:bg-green-700">
                Create Account
              </Button>

              <p className="text-xs text-center text-gray-600">
                By registering, you agree to our terms and conditions
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </Card>

      {showForgotPassword && (
        <ForgotPassword
          onClose={() => setShowForgotPassword(false)}
          userType="customer"
        />
      )}
    </div>
  );
}