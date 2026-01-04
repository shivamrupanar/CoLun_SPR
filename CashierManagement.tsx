import { useState, useEffect } from 'react';
import { UserCog, Plus, Trash2, Mail, Lock, Hash, Building2, Eye, EyeOff } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select } from './ui/select';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';

interface Cashier {
  id: string;
  email: string;
  name: string;
  pin: string;
  collegeCode: string;
  collegeName?: string;
  createdAt: string;
}

interface College {
  id: string;
  code: string;
  name: string;
}

interface CashierManagementProps {
  colleges: College[];
}

const API_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-d1975a47`;

export function CashierManagement({ colleges }: CashierManagementProps) {
  const [cashiers, setCashiers] = useState<Cashier[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState<string>('');
  const [showPins, setShowPins] = useState<Record<string, boolean>>({});
  
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    pin: '',
    collegeCode: '',
  });
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchCashiers();
  }, []);

  const fetchCashiers = async () => {
    try {
      const response = await fetch(`${API_BASE}/admin/cashiers`, {
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
        },
      });
      const data = await response.json();
      if (data.cashiers) {
        setCashiers(data.cashiers);
      }
    } catch (error) {
      console.error('Error fetching cashiers:', error);
    }
  };

  const handleAddCashier = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.email || !formData.password || !formData.name || !formData.pin || !formData.collegeCode) {
      setError('All fields are required');
      return;
    }

    if (formData.pin.length !== 4 || !/^\d{4}$/.test(formData.pin)) {
      setError('PIN must be exactly 4 digits');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/admin/cashiers/add`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Cashier added successfully!');
        setFormData({ email: '', password: '', name: '', pin: '', collegeCode: '' });
        setShowAddForm(false);
        fetchCashiers();
      } else {
        setError(data.error || 'Failed to add cashier');
      }
    } catch (error) {
      console.error('Error adding cashier:', error);
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCashier = async (cashierEmail: string, collegeCode: string) => {
    if (!confirm(`Are you sure you want to delete cashier ${cashierEmail}?`)) {
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/admin/cashiers/${encodeURIComponent(cashierEmail)}?collegeCode=${collegeCode}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${publicAnonKey}`,
        },
      });

      const data = await response.json();

      if (data.success) {
        setSuccess('Cashier deleted successfully!');
        fetchCashiers();
      } else {
        setError(data.error || 'Failed to delete cashier');
      }
    } catch (error) {
      console.error('Error deleting cashier:', error);
      setError('Network error. Please try again.');
    }
  };

  const togglePinVisibility = (cashierId: string) => {
    setShowPins(prev => ({ ...prev, [cashierId]: !prev[cashierId] }));
  };

  const filteredCashiers = selectedCollege 
    ? cashiers.filter(c => c.collegeCode === selectedCollege)
    : cashiers;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
            <UserCog className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h3 className="text-lg">Cashier Management</h3>
            <p className="text-sm text-gray-600">Manage cashiers for each college</p>
          </div>
        </div>
        <Button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add Cashier
        </Button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {showAddForm && (
        <Card className="p-6 bg-indigo-50 border-indigo-200">
          <h4 className="mb-4">Add New Cashier</h4>
          <form onSubmit={handleAddCashier} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cashier-name">Name *</Label>
                <Input
                  id="cashier-name"
                  type="text"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cashier-email">Email *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="cashier-email"
                    type="email"
                    placeholder="cashier@college.edu"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="cashier-password">Password *</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="cashier-password"
                    type="password"
                    placeholder="Password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="cashier-pin">4-Digit PIN *</Label>
                <div className="relative">
                  <Hash className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="cashier-pin"
                    type="text"
                    placeholder="1234"
                    maxLength={4}
                    value={formData.pin}
                    onChange={(e) => setFormData({ ...formData, pin: e.target.value.replace(/\D/g, '') })}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cashier-college">Assign to College *</Label>
              <div className="relative">
                <Building2 className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <select
                  id="cashier-college"
                  value={formData.collegeCode}
                  onChange={(e) => setFormData({ ...formData, collegeCode: e.target.value })}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  required
                >
                  <option value="">Select College</option>
                  {colleges.map((college) => (
                    <option key={college.code} value={college.code}>
                      {college.name} ({college.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-3">
              <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700">
                {loading ? 'Adding...' : 'Add Cashier'}
              </Button>
              <Button type="button" onClick={() => setShowAddForm(false)} className="bg-gray-500 hover:bg-gray-600">
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Label htmlFor="filter-college">Filter by College:</Label>
          <select
            id="filter-college"
            value={selectedCollege}
            onChange={(e) => setSelectedCollege(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          >
            <option value="">All Colleges</option>
            {colleges.map((college) => (
              <option key={college.code} value={college.code}>
                {college.name}
              </option>
            ))}
          </select>
        </div>

        {filteredCashiers.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No cashiers found</p>
        ) : (
          <div className="grid gap-4">
            {filteredCashiers.map((cashier) => (
              <Card key={cashier.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <UserCog className="w-5 h-5 text-indigo-600" />
                      <h4 className="font-medium">{cashier.name}</h4>
                      <span className="px-2 py-1 bg-indigo-100 text-indigo-700 rounded text-xs">
                        {cashier.collegeCode}
                      </span>
                    </div>
                    
                    <div className="space-y-1 text-sm">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">{cashier.email}</span>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Hash className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">PIN:</span>
                        <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                          {showPins[cashier.id] ? cashier.pin : '••••'}
                        </code>
                        <button
                          onClick={() => togglePinVisibility(cashier.id)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          {showPins[cashier.id] ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">{cashier.collegeName || cashier.collegeCode}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    onClick={() => handleDeleteCashier(cashier.email, cashier.collegeCode)}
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
    </div>
  );
}