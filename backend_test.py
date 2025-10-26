import requests
import sys
import json
import base64
from datetime import datetime
from pathlib import Path

class FridgeRecipeAPITester:
    def __init__(self, base_url="https://smart-meal-finder-5.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        if files:
            # Remove Content-Type for file uploads
            headers.pop('Content-Type', None)

        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                try:
                    error_detail = response.json().get('detail', 'Unknown error')
                    details += f", Error: {error_detail}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {}
            return None

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_user_registration(self):
        """Test user registration"""
        test_user_data = {
            "username": f"testuser_{datetime.now().strftime('%H%M%S')}",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "dietary_preferences": ["Vegetarian", "Gluten-Free"]
        }
        
        response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if response and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        # First register a user
        test_user_data = {
            "username": f"loginuser_{datetime.now().strftime('%H%M%S')}",
            "email": f"login_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "LoginPass123!"
        }
        
        # Register user
        reg_response = self.run_test(
            "User Registration for Login Test",
            "POST",
            "auth/register",
            200,
            data=test_user_data
        )
        
        if not reg_response:
            return False
        
        # Clear token to test login
        self.token = None
        
        # Test login
        login_data = {
            "email": test_user_data["email"],
            "password": test_user_data["password"]
        }
        
        response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        
        if response and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_get_current_user(self):
        """Test getting current user info"""
        response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return response is not None

    def test_update_preferences(self):
        """Test updating dietary preferences"""
        preferences_data = {
            "dietary_preferences": ["Vegan", "Keto", "Nut-Free"]
        }
        
        response = self.run_test(
            "Update Dietary Preferences",
            "PUT",
            "auth/preferences",
            200,
            data=preferences_data
        )
        return response is not None

    def test_fridge_analysis(self):
        """Test fridge photo analysis (mock image)"""
        # Create a simple test image (1x1 pixel PNG)
        test_image_data = base64.b64decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAGA4nEKtAAAAABJRU5ErkJggg=="
        )
        
        files = {
            'file': ('test_fridge.png', test_image_data, 'image/png')
        }
        
        response = self.run_test(
            "Fridge Photo Analysis",
            "POST",
            "recipes/analyze",
            200,
            files=files
        )
        
        if response and 'recipes' in response:
            self.recipe_ids = [recipe['id'] for recipe in response['recipes']]
            return True
        return False

    def test_get_recipes(self):
        """Test getting user recipes"""
        response = self.run_test(
            "Get User Recipes",
            "GET",
            "recipes",
            200
        )
        return response is not None

    def test_get_recipe_detail(self):
        """Test getting specific recipe details"""
        if not hasattr(self, 'recipe_ids') or not self.recipe_ids:
            self.log_test("Get Recipe Detail", False, "No recipe IDs available")
            return False
        
        recipe_id = self.recipe_ids[0]
        response = self.run_test(
            "Get Recipe Detail",
            "GET",
            f"recipes/{recipe_id}",
            200
        )
        return response is not None

    def test_save_recipe(self):
        """Test saving/unsaving a recipe"""
        if not hasattr(self, 'recipe_ids') or not self.recipe_ids:
            self.log_test("Save Recipe", False, "No recipe IDs available")
            return False
        
        recipe_id = self.recipe_ids[0]
        response = self.run_test(
            "Toggle Save Recipe",
            "PUT",
            f"recipes/{recipe_id}/save",
            200
        )
        return response is not None

    def test_create_shopping_list(self):
        """Test creating shopping list from recipes"""
        if not hasattr(self, 'recipe_ids') or not self.recipe_ids:
            self.log_test("Create Shopping List", False, "No recipe IDs available")
            return False
        
        shopping_list_data = {
            "recipe_ids": self.recipe_ids[:1],  # Use first recipe
            "name": f"Test Shopping List {datetime.now().strftime('%H%M%S')}"
        }
        
        response = self.run_test(
            "Create Shopping List",
            "POST",
            "shopping-list",
            200,
            data=shopping_list_data
        )
        
        if response and 'id' in response:
            self.shopping_list_id = response['id']
            return True
        return False

    def test_get_shopping_lists(self):
        """Test getting user shopping lists"""
        response = self.run_test(
            "Get Shopping Lists",
            "GET",
            "shopping-list",
            200
        )
        return response is not None

    def test_delete_shopping_list(self):
        """Test deleting a shopping list"""
        if not hasattr(self, 'shopping_list_id'):
            self.log_test("Delete Shopping List", False, "No shopping list ID available")
            return False
        
        response = self.run_test(
            "Delete Shopping List",
            "DELETE",
            f"shopping-list/{self.shopping_list_id}",
            200
        )
        return response is not None

    def test_delete_recipe(self):
        """Test deleting a recipe"""
        if not hasattr(self, 'recipe_ids') or not self.recipe_ids:
            self.log_test("Delete Recipe", False, "No recipe IDs available")
            return False
        
        recipe_id = self.recipe_ids[-1]  # Use last recipe to avoid affecting other tests
        response = self.run_test(
            "Delete Recipe",
            "DELETE",
            f"recipes/{recipe_id}",
            200
        )
        return response is not None

    def run_all_tests(self):
        """Run all API tests in sequence"""
        print("🚀 Starting FridgeChef API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Authentication tests
        if not self.test_user_registration():
            print("❌ Registration failed - stopping tests")
            return False
        
        self.test_user_login()
        self.test_get_current_user()
        self.test_update_preferences()
        
        # Recipe tests
        if self.test_fridge_analysis():
            self.test_get_recipes()
            self.test_get_recipe_detail()
            self.test_save_recipe()
            
            # Shopping list tests
            if self.test_create_shopping_list():
                self.test_get_shopping_lists()
                self.test_delete_shopping_list()
            
            # Cleanup
            self.test_delete_recipe()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        return self.tests_passed == self.tests_run

def main():
    tester = FridgeRecipeAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    results = {
        "timestamp": datetime.now().isoformat(),
        "total_tests": tester.tests_run,
        "passed_tests": tester.tests_passed,
        "success_rate": (tester.tests_passed / tester.tests_run) * 100 if tester.tests_run > 0 else 0,
        "test_details": tester.test_results
    }
    
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump(results, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())