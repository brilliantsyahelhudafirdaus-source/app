import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChefHat, Home, ShoppingCart, Settings, LogOut } from 'lucide-react';

const Navigation = ({ user, onLogout }) => {
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="glass-card border-b sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 flex items-center justify-center">
              <ChefHat className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-gray-800">FridgeChef</span>
          </Link>

          <div className="flex items-center gap-2">
            <Link to="/dashboard">
              <button
                data-testid="nav-dashboard"
                className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
              >
                <Home className="w-4 h-4 inline mr-2" />
                Dashboard
              </button>
            </Link>
            <Link to="/shopping-lists">
              <button
                data-testid="nav-shopping-lists"
                className={`nav-link ${isActive('/shopping-lists') ? 'active' : ''}`}
              >
                <ShoppingCart className="w-4 h-4 inline mr-2" />
                Shopping Lists
              </button>
            </Link>
            <Link to="/settings">
              <button
                data-testid="nav-settings"
                className={`nav-link ${isActive('/settings') ? 'active' : ''}`}
              >
                <Settings className="w-4 h-4 inline mr-2" />
                Settings
              </button>
            </Link>
            <Button
              onClick={onLogout}
              data-testid="nav-logout"
              variant="ghost"
              className="ml-2"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;