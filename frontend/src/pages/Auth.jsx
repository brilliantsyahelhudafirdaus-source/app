import { useState } from 'react';
import axios from 'axios';
import { API } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { ChefHat, Refrigerator, Utensils } from 'lucide-react';

const Auth = ({ setUser }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : formData;

      const response = await axios.post(`${API}${endpoint}`, payload);
      localStorage.setItem('token', response.data.token);
      setUser(response.data.user);
      toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #fff7ed 100%)' }}>
      <div className="w-full max-w-6xl grid md:grid-cols-2 gap-8 items-center">
        {/* Left Side - Branding */}
        <div className="space-y-6 fade-in">
          <div className="flex items-center gap-3">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
              <ChefHat className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-5xl font-bold text-gray-800">FridgeChef</h1>
          </div>
          <p className="text-xl text-gray-600 leading-relaxed">
            Transform your fridge contents into delicious, personalized recipes instantly with AI-powered culinary intelligence.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4">
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <Refrigerator className="w-8 h-8 text-teal-500" />
              <h3 className="font-semibold text-gray-800">Snap & Analyze</h3>
              <p className="text-sm text-gray-600">Upload fridge photo for instant ingredient detection</p>
            </div>
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <Utensils className="w-8 h-8 text-cyan-500" />
              <h3 className="font-semibold text-gray-800">Smart Recipes</h3>
              <p className="text-sm text-gray-600">Get personalized recipes with nutrition info</p>
            </div>
          </div>
        </div>

        {/* Right Side - Auth Form */}
        <div className="glass-card rounded-3xl p-8 slide-in">
          <div className="space-y-6">
            <div>
              <h2 className="text-3xl font-bold text-gray-800 mb-2">
                {isLogin ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p className="text-gray-600">
                {isLogin ? 'Sign in to continue cooking' : 'Start your culinary journey'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <Label htmlFor="username" data-testid="username-label">Username</Label>
                  <Input
                    id="username"
                    data-testid="username-input"
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required={!isLogin}
                    className="mt-1"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="email" data-testid="email-label">Email</Label>
                <Input
                  id="email"
                  data-testid="email-input"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="password" data-testid="password-label">Password</Label>
                <Input
                  id="password"
                  data-testid="password-input"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="mt-1"
                />
              </div>

              <Button
                type="submit"
                data-testid="auth-submit-button"
                className="w-full btn-primary h-12 text-base"
                disabled={loading}
              >
                {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Create Account')}
              </Button>
            </form>

            <div className="text-center">
              <button
                type="button"
                data-testid="toggle-auth-mode-button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-teal-600 hover:text-teal-700 font-medium transition-colors"
              >
                {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;