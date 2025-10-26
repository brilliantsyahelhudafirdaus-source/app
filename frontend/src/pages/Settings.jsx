import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, getAuthHeader } from '@/App';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import Navigation from '@/components/Navigation';

const dietaryOptions = [
  'Vegetarian',
  'Vegan',
  'Gluten-Free',
  'Dairy-Free',
  'Nut-Free',
  'Low-Carb',
  'Keto',
  'Paleo',
  'Halal',
  'Kosher'
];

const Settings = ({ user, onLogout, setUser }) => {
  const [preferences, setPreferences] = useState([]);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (user?.dietary_preferences) {
      setPreferences(user.dietary_preferences);
    }
  }, [user]);

  const handleToggle = (option) => {
    setPreferences((prev) =>
      prev.includes(option)
        ? prev.filter((p) => p !== option)
        : [...prev, option]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await axios.put(
        `${API}/auth/preferences`,
        { dietary_preferences: preferences },
        { headers: getAuthHeader() }
      );
      
      // Update user in App state
      setUser({ ...user, dietary_preferences: preferences });
      toast.success('Preferences saved!');
    } catch (error) {
      toast.error('Failed to save preferences');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #fff7ed 100%)' }}>
      <Navigation user={user} onLogout={onLogout} />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="glass-card rounded-3xl p-8 fade-in">
          <h1 className="text-4xl font-bold text-gray-800 mb-2">Settings</h1>
          <p className="text-gray-600 mb-8">Customize your recipe preferences</p>

          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Dietary Preferences</h2>
              <p className="text-gray-600 mb-4">
                Select your dietary restrictions to get personalized recipe recommendations
              </p>

              <div className="grid md:grid-cols-2 gap-4">
                {dietaryOptions.map((option) => (
                  <div
                    key={option}
                    data-testid={`preference-${option.toLowerCase().replace(/\s+/g, '-')}`}
                    className="flex items-center space-x-3 p-4 bg-white rounded-xl hover:bg-teal-50 transition-colors cursor-pointer"
                    onClick={() => handleToggle(option)}
                  >
                    <Checkbox
                      id={option}
                      checked={preferences.includes(option)}
                      onCheckedChange={() => handleToggle(option)}
                    />
                    <Label
                      htmlFor={option}
                      className="flex-1 cursor-pointer font-medium text-gray-700"
                    >
                      {option}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4">
              <Button
                onClick={handleSave}
                data-testid="save-preferences-button"
                className="w-full btn-primary h-12 text-lg"
                disabled={saving}
              >
                <Save className="w-5 h-5 mr-2" />
                {saving ? 'Saving...' : 'Save Preferences'}
              </Button>
            </div>

            <div className="border-t pt-6 mt-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">Account Information</h2>
              <div className="space-y-2 text-gray-600">
                <p><span className="font-semibold">Username:</span> {user?.username}</p>
                <p><span className="font-semibold">Email:</span> {user?.email}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;