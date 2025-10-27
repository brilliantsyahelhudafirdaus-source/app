from fastapi import FastAPI, APIRouter, HTTPException, Depends, File, UploadFile, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'fridge_recipe_app')]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET_KEY', 'your_super_secret_key')
JWT_ALGORITHM = os.environ.get('JWT_ALGORITHM', 'HS256')
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.environ.get('JWT_ACCESS_TOKEN_EXPIRE_MINUTES', 10080))

# LLM API Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ========== MODELS ==========
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str
    dietary_preferences: Optional[List[str]] = []

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    username: str
    email: str
    dietary_preferences: List[str] = []
    created_at: str

class UserPreferencesUpdate(BaseModel):
    dietary_preferences: List[str]

class Recipe(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    title: str
    description: str
    ingredients: List[str]
    instructions: List[str]
    nutritional_info: dict
    fridge_analysis: str
    created_at: str
    saved: bool = False

class ShoppingListItem(BaseModel):
    ingredient: str
    quantity: str
    checked: bool = False

class ShoppingList(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    recipe_ids: List[str]
    items: List[ShoppingListItem]
    created_at: str
    name: str

class ShoppingListCreate(BaseModel):
    recipe_ids: List[str]
    name: str

# ========== AUTH HELPERS ==========
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ========== AUTH ROUTES ==========
@api_router.post("/auth/register")
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "username": user_data.username,
        "email": user_data.email,
        "password_hash": hash_password(user_data.password),
        "dietary_preferences": user_data.dietary_preferences,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.users.insert_one(user_doc)
    
    token = create_access_token({"sub": user_id})
    return {
        "token": token,
        "user": User(
            id=user_id,
            username=user_data.username,
            email=user_data.email,
            dietary_preferences=user_data.dietary_preferences,
            created_at=user_doc["created_at"]
        )
    }

@api_router.post("/auth/login")
async def login(login_data: UserLogin):
    user = await db.users.find_one({"email": login_data.email})
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_access_token({"sub": user["id"]})
    return {
        "token": token,
        "user": User(
            id=user["id"],
            username=user["username"],
            email=user["email"],
            dietary_preferences=user.get("dietary_preferences", []),
            created_at=user["created_at"]
        )
    }

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

@api_router.put("/auth/preferences")
async def update_preferences(prefs: UserPreferencesUpdate, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"dietary_preferences": prefs.dietary_preferences}}
    )
    return {"message": "Preferences updated", "dietary_preferences": prefs.dietary_preferences}

# ========== RECIPE ROUTES ==========
@api_router.post("/recipes/analyze")
async def analyze_fridge(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    try:
        # Read image file
        image_bytes = await file.read()
        image_base64 = base64.b64encode(image_bytes).decode('utf-8')
        
        # Get dietary preferences
        dietary_prefs = current_user.get('dietary_preferences', [])
        dietary_text = f" with dietary preferences: {', '.join(dietary_prefs)}" if dietary_prefs else ""
        
        # Create LLM chat instance
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message="You are a professional chef and nutritionist. Analyze fridge images and generate creative, personalized recipes."
        ).with_model("openai", "gpt-5")
        
        # Create message with image
        image_content = ImageContent(image_base64=image_base64)
        user_message = UserMessage(
            text=f"""Analyze this fridge image and generate 3 creative recipe suggestions{dietary_text}. 
            
            For each recipe, provide:
            1. Recipe title
            2. Brief description
            3. List of ingredients with quantities
            4. Step-by-step instructions
            5. Nutritional information (calories, protein, carbs, fats, fiber per serving)
            6. Brief analysis of what ingredients you identified in the fridge
            
            Format your response as JSON with this structure:
            {{
                "fridge_analysis": "detailed analysis of visible ingredients",
                "recipes": [
                    {{
                        "title": "Recipe Name",
                        "description": "Brief description",
                        "ingredients": ["ingredient 1 with quantity", "ingredient 2 with quantity"],
                        "instructions": ["step 1", "step 2"],
                        "nutritional_info": {{
                            "servings": 2,
                            "calories": 450,
                            "protein_g": 25,
                            "carbs_g": 40,
                            "fats_g": 15,
                            "fiber_g": 8
                        }}
                    }}
                ]
            }}
            """,
            file_contents=[image_content]
        )
        
        # Get AI response
        response = await chat.send_message(user_message)
        
        # Parse JSON response
        import json
        # Extract JSON from response (handle markdown code blocks)
        response_text = response.strip()
        if "```json" in response_text:
            response_text = response_text.split("```json")[1].split("```")[0].strip()
        elif "```" in response_text:
            response_text = response_text.split("```")[1].split("```")[0].strip()
        
        ai_data = json.loads(response_text)
        
        # Save recipes to database
        saved_recipes = []
        for recipe_data in ai_data.get("recipes", []):
            recipe_id = str(uuid.uuid4())
            recipe_doc = {
                "id": recipe_id,
                "user_id": current_user["id"],
                "title": recipe_data["title"],
                "description": recipe_data["description"],
                "ingredients": recipe_data["ingredients"],
                "instructions": recipe_data["instructions"],
                "nutritional_info": recipe_data["nutritional_info"],
                "fridge_analysis": ai_data.get("fridge_analysis", ""),
                "created_at": datetime.now(timezone.utc).isoformat(),
                "saved": False
            }
            await db.recipes.insert_one(recipe_doc)
            saved_recipes.append(Recipe(**recipe_doc))
        
        return {
            "recipes": saved_recipes,
            "fridge_analysis": ai_data.get("fridge_analysis", "")
        }
    
    except Exception as e:
        logging.error(f"Error analyzing fridge: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to analyze image: {str(e)}")

@api_router.get("/recipes", response_model=List[Recipe])
async def get_recipes(current_user: dict = Depends(get_current_user)):
    recipes = await db.recipes.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return recipes

@api_router.get("/recipes/{recipe_id}", response_model=Recipe)
async def get_recipe(recipe_id: str, current_user: dict = Depends(get_current_user)):
    recipe = await db.recipes.find_one({"id": recipe_id, "user_id": current_user["id"]}, {"_id": 0})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    return recipe

@api_router.put("/recipes/{recipe_id}/save")
async def toggle_save_recipe(recipe_id: str, current_user: dict = Depends(get_current_user)):
    recipe = await db.recipes.find_one({"id": recipe_id, "user_id": current_user["id"]})
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    new_saved_status = not recipe.get("saved", False)
    await db.recipes.update_one(
        {"id": recipe_id},
        {"$set": {"saved": new_saved_status}}
    )
    return {"saved": new_saved_status}

@api_router.delete("/recipes/{recipe_id}")
async def delete_recipe(recipe_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.recipes.delete_one({"id": recipe_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Recipe not found")
    return {"message": "Recipe deleted"}

# ========== SHOPPING LIST ROUTES ==========
@api_router.post("/shopping-list", response_model=ShoppingList)
async def create_shopping_list(data: ShoppingListCreate, current_user: dict = Depends(get_current_user)):
    # Fetch recipes
    recipes = await db.recipes.find(
        {"id": {"$in": data.recipe_ids}, "user_id": current_user["id"]},
        {"_id": 0}
    ).to_list(100)
    
    if not recipes:
        raise HTTPException(status_code=404, detail="No recipes found")
    
    # Aggregate all ingredients
    all_ingredients = []
    for recipe in recipes:
        for ingredient in recipe.get("ingredients", []):
            all_ingredients.append(ShoppingListItem(ingredient=ingredient, quantity="", checked=False))
    
    list_id = str(uuid.uuid4())
    shopping_list_doc = {
        "id": list_id,
        "user_id": current_user["id"],
        "recipe_ids": data.recipe_ids,
        "items": [item.model_dump() for item in all_ingredients],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "name": data.name
    }
    
    await db.shopping_lists.insert_one(shopping_list_doc)
    return ShoppingList(**shopping_list_doc)

@api_router.get("/shopping-list", response_model=List[ShoppingList])
async def get_shopping_lists(current_user: dict = Depends(get_current_user)):
    lists = await db.shopping_lists.find({"user_id": current_user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return lists

@api_router.delete("/shopping-list/{list_id}")
async def delete_shopping_list(list_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.shopping_lists.delete_one({"id": list_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Shopping list not found")
    return {"message": "Shopping list deleted"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
