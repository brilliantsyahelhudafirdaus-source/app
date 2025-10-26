import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, getAuthHeader } from '@/App';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, Clock, Users, Flame, ShoppingCart } from 'lucide-react';
import Navigation from '@/components/Navigation';

const RecipeDetail = ({ user, onLogout }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRecipe();
  }, [id]);

  const fetchRecipe = async () => {
    try {
      const response = await axios.get(`${API}/recipes/${id}`, {
        headers: getAuthHeader()
      });
      setRecipe(response.data);
    } catch (error) {
      toast.error('Failed to load recipe');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateShoppingList = async () => {
    try {
      await axios.post(
        `${API}/shopping-list`,
        {
          recipe_ids: [id],
          name: `${recipe.title} - Shopping List`
        },
        { headers: getAuthHeader() }
      );
      toast.success('Shopping list created!');
      navigate('/shopping-lists');
    } catch (error) {
      toast.error('Failed to create shopping list');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading recipe...</div>
      </div>
    );
  }

  if (!recipe) return null;

  const nutrition = recipe.nutritional_info || {};

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #f0fdfa 0%, #fff7ed 100%)' }}>
      <Navigation user={user} onLogout={onLogout} />

      <div className="max-w-5xl mx-auto px-4 py-8">
        <Button
          onClick={() => navigate('/dashboard')}
          data-testid="back-button"
          variant="ghost"
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Recipes
        </Button>

        <div className="glass-card rounded-3xl p-8 space-y-8 fade-in">
          {/* Header */}
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-4" data-testid="recipe-title">{recipe.title}</h1>
            <p className="text-lg text-gray-600" data-testid="recipe-description">{recipe.description}</p>
          </div>

          {/* Fridge Analysis */}
          {recipe.fridge_analysis && (
            <div className="bg-teal-50 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-teal-900 mb-2">Ingredients Found in Your Fridge</h3>
              <p className="text-teal-700" data-testid="fridge-analysis">{recipe.fridge_analysis}</p>
            </div>
          )}

          {/* Nutritional Info */}
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Nutritional Information</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-gradient-to-br from-orange-100 to-orange-50 rounded-xl p-4 text-center">
                <Flame className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                <div className="text-2xl font-bold text-gray-800" data-testid="nutrition-calories">{nutrition.calories || 0}</div>
                <div className="text-sm text-gray-600">Calories</div>
              </div>
              <div className="bg-gradient-to-br from-blue-100 to-blue-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-gray-800" data-testid="nutrition-protein">{nutrition.protein_g || 0}g</div>
                <div className="text-sm text-gray-600">Protein</div>
              </div>
              <div className="bg-gradient-to-br from-yellow-100 to-yellow-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-gray-800" data-testid="nutrition-carbs">{nutrition.carbs_g || 0}g</div>
                <div className="text-sm text-gray-600">Carbs</div>
              </div>
              <div className="bg-gradient-to-br from-purple-100 to-purple-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-gray-800" data-testid="nutrition-fats">{nutrition.fats_g || 0}g</div>
                <div className="text-sm text-gray-600">Fats</div>
              </div>
              <div className="bg-gradient-to-br from-green-100 to-green-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-gray-800" data-testid="nutrition-fiber">{nutrition.fiber_g || 0}g</div>
                <div className="text-sm text-gray-600">Fiber</div>
              </div>
            </div>
            <p className="text-center text-sm text-gray-500 mt-4">
              Servings: <span data-testid="nutrition-servings">{nutrition.servings || 1}</span>
            </p>
          </div>

          {/* Ingredients */}
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Ingredients</h2>
            <ul className="space-y-2">
              {recipe.ingredients?.map((ingredient, index) => (
                <li
                  key={index}
                  data-testid={`ingredient-${index}`}
                  className="flex items-start gap-3 p-3 bg-white rounded-xl"
                >
                  <div className="w-2 h-2 bg-teal-500 rounded-full mt-2" />
                  <span className="text-gray-700">{ingredient}</span>
                </li>
              ))}
            </ul>
            <Button
              onClick={handleCreateShoppingList}
              data-testid="create-shopping-list-button"
              className="w-full mt-4 btn-secondary"
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              Create Shopping List
            </Button>
          </div>

          {/* Instructions */}
          <div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Instructions</h2>
            <ol className="space-y-4">
              {recipe.instructions?.map((instruction, index) => (
                <li
                  key={index}
                  data-testid={`instruction-${index}`}
                  className="flex gap-4 p-4 bg-white rounded-xl"
                >
                  <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-teal-500 to-cyan-500 text-white rounded-full flex items-center justify-center font-bold">
                    {index + 1}
                  </div>
                  <p className="text-gray-700 flex-1">{instruction}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecipeDetail;