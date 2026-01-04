import { useState, useEffect } from 'react';
import { X, Plus, Building2, Key, CreditCard, Trash2, Eye, EyeOff, Users } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { College } from '../types';
import { adminAPI } from '../api/client';
import { CashierManagement } from './CashierManagement';

interface AdminPanelProps {
  onClose: () => void;
}

export function AdminPanel({ onClose }: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'colleges' | 'cashiers'>('colleges');
  const [colleges, setColleges] = useState<College[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    razorpayKeyId: '',
    razorpayKeySecret: '',
  });
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetchColleges();
  }, []);

  const fetchColleges = async () => {
    try {
      const response = await adminAPI.getColleges();
      if (response.colleges) {
        setColleges(response.colleges);
      }
    } catch (error) {
      console.error('Error fetching colleges:', error);
    }
  };

  const handleAddCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.code || !formData.name) {
      setError('College code and name are required');
      return;
    }

    setLoading(true);

    try {
      const response = await adminAPI.addCollege(formData);

      if (response.success) {
        setSuccess('College added successfully!');
        setFormData({ code: '', name: '', razorpayKeyId: '', razorpayKeySecret: '' });
        setShowAddForm(false);
        fetchColleges();
      } else {
        setError(response.error || 'Failed to add college');
      }
    } catch (error) {
      console.error('Error adding college:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCollege = async (collegeCode: string) => {
    if (!confirm(`Are you sure you want to delete ${collegeCode}? This will remove all associated data.`)) {
      return;
    }

    try {
      const response = await adminAPI.deleteCollege(collegeCode);

      if (response.success) {
        setSuccess('College deleted successfully!');
        fetchColleges();
      } else {
        setError(response.error || 'Failed to delete college');
      }
    } catch (error) {
      console.error('Error deleting college:', error);
      setError('Network error. Please try again.');
    }
  };

  const toggleSecretVisibility = (collegeId: string) => {
    setShowSecrets(prev => ({ ...prev, [collegeId]: !prev[collegeId] }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
              <Building2 className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h2 className="text-xl">Admin Panel</h2>
              <p className="text-sm text-gray-600">Manage colleges and payment gateways</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-6 h-6" />
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b">
          <button
            onClick={() => setActiveTab('colleges')}
            className={`px-4 py-2 -mb-px border-b-2 transition-colors ${
              activeTab === 'colleges'
                ? 'border-purple-600 text-purple-600'
                : 'border-transparent text-gray-600 hover:text-purple-600'
            }`}
          >
            <Building2 className="w-4 h-4 inline mr-2" />
            Colleges
          </button>
          <button
            onClick={() => setActiveTab('cashiers')}
            className={`px-4 py-2 -mb-px border-b-2 transition-colors ${
              activeTab === 'cashiers'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-gray-600 hover:text-indigo-600'
            }`}
          >
            <Users className="w-4 h-4 inline mr-2" />
            Cashiers
          </button>
        </div>

        {activeTab === 'colleges' ? (
          <>
            <div className="mb-6">
              <Button
                onClick={() => setShowAddForm(!showAddForm)}
                className="bg-purple-600 hover:bg-purple-700"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New College
              </Button>
            </div>

            {showAddForm && (
              <Card className="p-6 mb-6 bg-purple-50 border-purple-200">
                <h3 className="mb-4">Add New College</h3>
                <form onSubmit={handleAddCollege} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="code">College Code *</Label>
                      <Input
                        id="code"
                        type="text"
                        placeholder="e.g., MIT"
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="name">College Name *</Label>
                      <Input
                        id="name"
                        type="text"
                        placeholder="e.g., MIT College"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="razorpayKeyId">Razorpay Key ID</Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="razorpayKeyId"
                        type="text"
                        placeholder="rzp_test_xxxxxxxxxx"
                        value={formData.razorpayKeyId}
                        onChange={(e) => setFormData({ ...formData, razorpayKeyId: e.target.value })}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="razorpayKeySecret">Razorpay Key Secret</Label>
                    <div className="relative">
                      <Key className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="razorpayKeySecret"
                        type="password"
                        placeholder="Your Razorpay secret key"
                        value={formData.razorpayKeySecret}
                        onChange={(e) => setFormData({ ...formData, razorpayKeySecret: e.target.value })}
                        className="pl-10"
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button type="submit" disabled={loading} className="bg-purple-600 hover:bg-purple-700">
                      {loading ? 'Adding...' : 'Add College'}
                    </Button>
                    <Button type="button" onClick={() => setShowAddForm(false)} className="bg-gray-500 hover:bg-gray-600">
                      Cancel
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            <div className="space-y-4">
              <h3 className="text-lg">Registered Colleges</h3>
              {colleges.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No colleges registered yet</p>
              ) : (
                <div className="grid gap-4">
                  {colleges.map((college) => (
                    <Card key={college.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Building2 className="w-5 h-5 text-purple-600" />
                            <h4 className="font-medium">{college.name}</h4>
                            <span className="px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs">
                              {college.code}
                            </span>
                          </div>
                          
                          <div className="space-y-2 text-sm">
                            <div className="flex items-center gap-2">
                              <CreditCard className="w-4 h-4 text-gray-400" />
                              <span className="text-gray-600">Razorpay Key ID:</span>
                              <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                                {college.razorpayKeyId || 'Not configured'}
                              </code>
                            </div>
                            
                            {college.razorpayKeySecret && (
                              <div className="flex items-center gap-2">
                                <Key className="w-4 h-4 text-gray-400" />
                                <span className="text-gray-600">Razorpay Secret:</span>
                                <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                                  {showSecrets[college.id] 
                                    ? college.razorpayKeySecret 
                                    : '••••••••••••'}
                                </code>
                                <button
                                  onClick={() => toggleSecretVisibility(college.id)}
                                  className="text-gray-500 hover:text-gray-700"
                                >
                                  {showSecrets[college.id] ? (
                                    <EyeOff className="w-4 h-4" />
                                  ) : (
                                    <Eye className="w-4 h-4" />
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <Button
                          onClick={() => handleDeleteCollege(college.code)}
                          className="bg-red-500 hover:bg-red-600"
                          size="sm"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <CashierManagement colleges={colleges} />
        )}
      </Card>
    </div>
  );
}