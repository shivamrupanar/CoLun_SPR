import { useState, useEffect } from 'react';
import { X, Edit2, Trash2, Plus, Save } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { MenuItem } from '../types';
import { menuAPI } from '../api/client';

interface MenuManagementProps {
  onClose: () => void;
}

export function MenuManagement({ onClose }: MenuManagementProps) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Edit state
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAvailable, setEditAvailable] = useState(true);

  // Add state
  const [addName, setAddName] = useState('');
  const [addPrice, setAddPrice] = useState('');
  const [addCategory, setAddCategory] = useState('South Indian');

  const fetchMenu = async () => {
    try {
      const response = await menuAPI.getAll();
      if (response.menu) {
        setMenuItems(response.menu);
      }
    } catch (error) {
      console.error('Error fetching menu:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditPrice(item.price.toString());
    setEditCategory(item.category);
    setEditAvailable(item.available);
  };

  const handleSave = async (itemId: string) => {
    try {
      const response = await menuAPI.update(itemId, {
        name: editName,
        price: parseFloat(editPrice),
        category: editCategory,
        available: editAvailable,
      });

      if (response.success) {
        setEditingId(null);
        fetchMenu();
      } else {
        alert('Failed to update item');
      }
    } catch (error) {
      console.error('Error updating item:', error);
      alert('Failed to update item');
    }
  };

  const handleDelete = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

    try {
      const response = await menuAPI.delete(itemId);
      if (response.success) {
        fetchMenu();
      } else {
        alert('Failed to delete item');
      }
    } catch (error) {
      console.error('Error deleting item:', error);
      alert('Failed to delete item');
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!addName || !addPrice || !addCategory) {
      alert('Please fill all fields');
      return;
    }

    try {
      const response = await menuAPI.add({
        name: addName,
        price: parseFloat(addPrice),
        category: addCategory,
      });

      if (response.success) {
        setShowAddForm(false);
        setAddName('');
        setAddPrice('');
        setAddCategory('South Indian');
        fetchMenu();
      } else {
        alert('Failed to add item');
      }
    } catch (error) {
      console.error('Error adding item:', error);
      alert('Failed to add item');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-4 flex items-center justify-between z-10">
          <h2 className="text-xl">Menu Management</h2>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-green-600 hover:bg-green-700"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Item
            </Button>
            <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {showAddForm && (
            <Card className="p-4 bg-green-50 border-green-200">
              <form onSubmit={handleAdd} className="space-y-3">
                <h3 className="font-medium">Add New Item</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="addName">Name</Label>
                    <Input
                      id="addName"
                      value={addName}
                      onChange={(e) => setAddName(e.target.value)}
                      placeholder="Item name"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="addPrice">Price (₹)</Label>
                    <Input
                      id="addPrice"
                      type="number"
                      value={addPrice}
                      onChange={(e) => setAddPrice(e.target.value)}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="addCategory">Category</Label>
                    <select
                      id="addCategory"
                      value={addCategory}
                      onChange={(e) => setAddCategory(e.target.value)}
                      className="w-full h-10 px-3 rounded-md border border-gray-300"
                    >
                      <option>South Indian</option>
                      <option>Snacks</option>
                      <option>Main Course</option>
                      <option>Starters</option>
                      <option>Beverages</option>
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" className="bg-green-600 hover:bg-green-700">
                    Add Item
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowAddForm(false);
                      setAddName('');
                      setAddPrice('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {['South Indian', 'Snacks', 'Main Course', 'Starters', 'Beverages'].map((category) => {
            const items = menuItems.filter((item) => item.category === category);
            if (items.length === 0) return null;

            return (
              <div key={category}>
                <h3 className="font-medium text-gray-700 mb-2">{category}</h3>
                <div className="space-y-2">
                  {items.map((item) => (
                    <Card key={item.id} className={`p-4 ${!item.available ? 'bg-gray-50' : ''}`}>
                      {editingId === item.id ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <div>
                              <Label>Name</Label>
                              <Input
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                              />
                            </div>
                            <div>
                              <Label>Price (₹)</Label>
                              <Input
                                type="number"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                              />
                            </div>
                            <div>
                              <Label>Category</Label>
                              <select
                                value={editCategory}
                                onChange={(e) => setEditCategory(e.target.value)}
                                className="w-full h-10 px-3 rounded-md border border-gray-300"
                              >
                                <option>South Indian</option>
                                <option>Snacks</option>
                                <option>Main Course</option>
                                <option>Starters</option>
                                <option>Beverages</option>
                              </select>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={editAvailable}
                                onChange={(e) => setEditAvailable(e.target.checked)}
                                className="w-4 h-4"
                              />
                              <span className="text-sm">Available</span>
                            </label>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleSave(item.id)}
                              className="bg-green-600 hover:bg-green-700"
                              size="sm"
                            >
                              <Save className="w-4 h-4 mr-2" />
                              Save
                            </Button>
                            <Button
                              onClick={() => setEditingId(null)}
                              variant="outline"
                              size="sm"
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{item.name}</h4>
                              {!item.available && (
                                <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                                  Unavailable
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600">₹{item.price}</p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              onClick={() => handleEdit(item)}
                              variant="outline"
                              size="sm"
                            >
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button
                              onClick={() => handleDelete(item.id)}
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
