import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, getAuthHeader } from '@/App';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Upload, ChefHat, BookmarkPlus, ShoppingCart, Settings, LogOut, Trash2, Sparkles } from 'lucide-react';
import Navigation from '@/components/Navigation';

const Dashboard = ({ user, onLogout }) => {
  const [recipes, setRecipes] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchRecipes();
  }, []);

  const fetchRecipes = async () => {
    try {
      const response = await axios.get(`${API}/recipes`, {
        headers: getAuthHeader()
      });
      setRecipes(response.data);
    } catch (error) {
      console.error('Failed to fetch recipes:', error);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      toast.error('Please select a fridge image first');
      return;
    }

    setAnalyzing(true);
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await axios.post(`${API}/recipes/analyze`, formData, {
        headers: {
          ...getAuthHeader(),
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success(`Generated ${response.data.recipes.length} recipes!`);
      setSelectedFile(null);
      setPreviewUrl(null);
      fetchRecipes();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to analyze image');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleDelete = async (recipeId) => {
    try {
      await axios.delete(`${API}/recipes/${recipeId}`, {
        headers: getAuthHeader()
      });
      toast.success('Recipe deleted');
      fetchRecipes();
    } catch (error) {
      toast.error('Failed to delete recipe');
    }
  };

  const handleToggleSave = async (recipeId) => {
    try {
      await axios.put(`${API}/recipes/${recipeId}/save`, {}, {
        headers: getAuthHeader()
      });
      fetchRecipes();
    } catch (error) {
      toast.error('Failed to update recipe');
    }
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #fff7ed 100%)' }}>
      <Navigation user={user} onLogout={onLogout} />

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Upload Section */}
        <div className="glass-card rounded-3xl p-8 mb-8 fade-in">
          <div className="flex items-center gap-3 mb-6">
            <Sparkles className="w-8 h-8 text-teal-500" />
            <h2 className="text-3xl font-bold text-gray-800">Analyze Your Fridge</h2>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <input
                type="file"
                id="fridge-upload"
                data-testid="fridge-upload-input"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <label htmlFor="fridge-upload">
                <div className="upload-zone" data-testid="upload-zone">
                  <Upload className="w-16 h-16 mx-auto mb-4 text-teal-500" />
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">Upload Fridge Photo</h3>
                  <p className="text-gray-600">Click to select an image of your fridge contents</p>
                </div>
              </label>
            </div>

            <div className="space-y-4">
              {previewUrl && (
                <div className="rounded-2xl overflow-hidden border-2 border-teal-200">
                  <img src={previewUrl} alt="Preview" className="w-full h-64 object-cover" />
                </div>
              )}
              <Button
                onClick={handleAnalyze}
                data-testid="analyze-button"
                disabled={!selectedFile || analyzing}
                className="w-full btn-primary h-14 text-lg"
              >
                {analyzing ? (
                  <span className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Analyzing with AI...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <ChefHat className="w-5 h-5" />
                    Generate Recipes
                  </span>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Recipes Section */}
        <div>
          <h2 className="text-3xl font-bold text-gray-800 mb-6">Your Recipes</h2>
          {recipes.length === 0 ? (
            <div className="glass-card rounded-2xl p-12 text-center">
              <ChefHat className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="text-xl text-gray-600">No recipes yet. Upload a fridge photo to get started!</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {recipes.map((recipe, index) => (
                <div
                  key={recipe.id}
                  data-testid={`recipe-card-${index}`}
                  className="recipe-card fade-in"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="p-6 space-y-4">
                    <div className="flex items-start justify-between">
                      <h3 className="text-xl font-bold text-gray-800 flex-1">{recipe.title}</h3>
                      <button
                        onClick={() => handleToggleSave(recipe.id)}
                        data-testid={`save-recipe-button-${index}`}
                        className="ml-2"
                      >
                        <BookmarkPlus
                          className={`w-6 h-6 ${recipe.saved ? 'fill-teal-500 text-teal-500' : 'text-gray-400'}`}
                        />
                      </button>
                    </div>

                    <p className="text-gray-600 line-clamp-2">{recipe.description}</p>

                    <div className="flex items-center gap-4 text-sm">
                      <span className="px-3 py-1 bg-teal-100 text-teal-700 rounded-full font-medium">
                        {recipe.nutritional_info?.calories || 0} cal
                      </span>
                      <span className="text-gray-500">
                        {recipe.ingredients?.length || 0} ingredients
                      </span>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Button
                        onClick={() => navigate(`/recipe/${recipe.id}`)}
                        data-testid={`view-recipe-button-${index}`}
                        className="flex-1 btn-primary"
                      >
                        View Recipe
                      </Button>
                      <Button
                        onClick={() => handleDelete(recipe.id)}
                        data-testid={`delete-recipe-button-${index}`}
                        variant="outline"
                        className="px-3"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;