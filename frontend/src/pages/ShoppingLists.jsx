import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, getAuthHeader } from '@/App';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ShoppingCart, Trash2, Calendar } from 'lucide-react';
import Navigation from '@/components/Navigation';

const ShoppingLists = ({ user, onLogout }) => {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchLists();
  }, []);

  const fetchLists = async () => {
    try {
      const response = await axios.get(`${API}/shopping-list`, {
        headers: getAuthHeader()
      });
      setLists(response.data);
    } catch (error) {
      toast.error('Failed to load shopping lists');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (listId) => {
    try {
      await axios.delete(`${API}/shopping-list/${listId}`, {
        headers: getAuthHeader()
      });
      toast.success('Shopping list deleted');
      fetchLists();
    } catch (error) {
      toast.error('Failed to delete shopping list');
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #fff7ed 100%)' }}>
      <Navigation user={user} onLogout={onLogout} />

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2">Shopping Lists</h1>
            <p className="text-gray-600">Manage your ingredient lists</p>
          </div>
        </div>

        {lists.length === 0 ? (
          <div className="glass-card rounded-2xl p-12 text-center">
            <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <p className="text-xl text-gray-600 mb-4">No shopping lists yet</p>
            <Button onClick={() => navigate('/dashboard')} className="btn-primary">
              Go to Recipes
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {lists.map((list, index) => (
              <div key={list.id} data-testid={`shopping-list-${index}`} className="glass-card rounded-2xl p-6 space-y-4 fade-in">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800 mb-1" data-testid={`list-name-${index}`}>{list.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(list.created_at)}</span>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleDelete(list.id)}
                    data-testid={`delete-list-button-${index}`}
                    variant="ghost"
                    size="sm"
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </div>

                <div className="bg-white rounded-xl p-4 max-h-64 overflow-y-auto">
                  <h4 className="font-semibold text-gray-700 mb-3">Items ({list.items?.length || 0})</h4>
                  <ul className="space-y-2">
                    {list.items?.map((item, itemIndex) => (
                      <li
                        key={itemIndex}
                        data-testid={`list-item-${index}-${itemIndex}`}
                        className="flex items-start gap-2 text-gray-600"
                      >
                        <div className="w-2 h-2 bg-teal-500 rounded-full mt-2 flex-shrink-0" />
                        <span className="flex-1">{item.ingredient}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ShoppingLists;