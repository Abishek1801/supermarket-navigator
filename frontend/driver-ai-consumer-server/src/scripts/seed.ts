import mongoose, { Schema } from 'mongoose';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// MongoDB URI must be provided via environment variable
const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('Error: MONGODB_URI environment variable is required');
  process.exit(1);
}
// TypeScript now knows MONGODB_URI is string after the check
const mongoUri: string = MONGODB_URI;

// Helper function to create slug from string
const createSlug = (str: string): string => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Define schemas inline (matching the models)
const ProductSchema = new Schema({
  type: { type: String, required: true },
  typeSlug: { type: String, required: true },
  name: { type: String, required: true },
  nameSlug: { type: String, required: true },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  count: { type: Number, required: true },
  price: { type: Number, required: true },
  image: { type: [String], default: [] },
  aisle: { type: String, required: true },
  storeId: { type: String, required: true },
  storeName: { type: String, required: true }
}, { timestamps: true });

const RecipeSchema = new Schema({
  name: { type: String, required: true },
  images: { type: [String], default: [] },
  products: [{ type: Schema.Types.ObjectId, ref: 'Product', required: true }]
}, { timestamps: true });

const UserNotificationSchema = new Schema({
  notificationType: { type: String, enum: ['discount', 'repeat_order'], required: true },
  type: { type: String },
  typeSlug: { type: String },
  name: { type: String },
  nameSlug: { type: String },
  brand: { type: String },
  brandSlug: { type: String },
  originalPrice: { type: Number },
  price: { type: Number },
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  message: { type: String },
  read: { type: Boolean, default: false }
}, { timestamps: true });

const DiscountSchema = new Schema({
  type: { type: String, required: true },
  typeSlug: { type: String, required: true },
  name: { type: String, required: true },
  nameSlug: { type: String, required: true },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  originalPrice: { type: Number, required: true },
  price: { type: Number, required: true }
}, { timestamps: true });

const BrandPromotionSchema = new Schema({
  type: { type: String },
  typeSlug: { type: String },
  name: { type: String },
  nameSlug: { type: String },
  brand: { type: String, required: true },
  brandSlug: { type: String, required: true },
  promotionExpires: { type: Date, required: true },
  discoveryExpires: { type: Date }
}, { timestamps: true });

// Product data with overlapping brands and types for promotion demo
// Using Unsplash and Pexels for realistic product images
const productDataRaw = [
  // Fruits - Brand "Dole" (will appear in multiple recipes - ORIGINAL BRAND)
  { type: 'banana', name: 'Yellow Bananas', brand: 'Dole', count: 1, price: 5, image: ['https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=400'], aisle: 'A1', storeId: 'store1', storeName: 'Main Store' },
  // Fruits - Brand "Chiquita" (ALTERNATIVE BRAND - will replace Dole when promotion is created)
  { type: 'banana', name: 'Yellow Bananas', brand: 'Chiquita', count: 1, price: 5.5, image: ['https://images.unsplash.com/photo-1603833665858-e61d17a86224?w=400'], aisle: 'A1', storeId: 'store1', storeName: 'Main Store' },
  { type: 'banana', name: 'Organic Bananas', brand: 'Dole', count: 1, price: 6, image: ['https://images.unsplash.com/photo-1603052875302-d376b7c0638a?w=400'], aisle: 'A1', storeId: 'store1', storeName: 'Main Store' },
  { type: 'apple', name: 'Red Delicious Apples', brand: 'Dole', count: 1, price: 4, image: ['https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400'], aisle: 'A1', storeId: 'store1', storeName: 'Main Store' },
  
  // Vegetables - Brand "Fresh Farms" (will appear in multiple recipes - ORIGINAL BRAND)
  { type: 'red pepper', name: 'Red Bell Peppers', brand: 'Fresh Farms', count: 1, price: 3, image: ['https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  // Vegetables - Brand "Dole" (ALTERNATIVE BRAND - will replace Fresh Farms when promotion is created)
  { type: 'red pepper', name: 'Red Bell Peppers', brand: 'Dole', count: 1, price: 3.2, image: ['https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'red pepper', name: 'Jalapeño Peppers', brand: 'Fresh Farms', count: 1, price: 4, image: ['https://images.unsplash.com/photo-1605218391430-3c2e5b0b0b0b?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'tomato', name: 'Cherry Tomatoes', brand: 'Fresh Farms', count: 1, price: 5, image: ['https://images.unsplash.com/photo-1592841200221-a6898a07e8b1?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  
  // Dairy - Brand "Organic Valley" (will appear in multiple recipes)
  { type: 'milk', name: 'Whole Milk', brand: 'Organic Valley', count: 1, price: 4, image: ['https://images.unsplash.com/photo-1563636619-e9143da7973b?w=400'], aisle: 'C3', storeId: 'store1', storeName: 'Main Store' },
  { type: 'cheese', name: 'Sharp Cheddar Cheese', brand: 'Organic Valley', count: 1, price: 7, image: ['https://images.unsplash.com/photo-1618164436263-4f37b1d5cfe0?w=400'], aisle: 'C3', storeId: 'store1', storeName: 'Main Store' },
  { type: 'yogurt', name: 'Greek Yogurt', brand: 'Organic Valley', count: 1, price: 5, image: ['https://images.unsplash.com/photo-1488477181946-6428a0291777?w=400'], aisle: 'C3', storeId: 'store1', storeName: 'Main Store' },
  
  // More products with different brands
  { type: 'bread', name: 'White Bread', brand: 'Wonder Bread', count: 1, price: 3, image: ['https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400'], aisle: 'D4', storeId: 'store1', storeName: 'Main Store' },
  { type: 'bread', name: 'Whole Wheat Bread', brand: 'Wonder Bread', count: 1, price: 4, image: ['https://images.unsplash.com/photo-1549931319-a545dcf3bc73?w=400'], aisle: 'D4', storeId: 'store1', storeName: 'Main Store' },
  { type: 'chicken', name: 'Boneless Chicken Breast', brand: 'Tyson', count: 1, price: 8, image: ['https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=400'], aisle: 'E5', storeId: 'store1', storeName: 'Main Store' },
  { type: 'beef', name: 'Ground Beef', brand: 'Tyson', count: 1, price: 9, image: ['https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRuhK-DYraJCGYM9njgVLBT9lJ4_n4EuMWh3Q&s'], aisle: 'E5', storeId: 'store1', storeName: 'Main Store' },
  { type: 'rice', name: 'Jasmine Rice', brand: 'Uncle Ben\'s', count: 1, price: 6, image: ['https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400'], aisle: 'F6', storeId: 'store1', storeName: 'Main Store' },
  { type: 'pasta', name: 'Spaghetti Pasta', brand: 'Barilla', count: 1, price: 3, image: ['https://i5.walmartimages.com/seo/Barilla-Classic-Non-GMO-Kosher-Certified-Penne-Pasta-16-oz_1dab454e-ceb6-4a79-aa5b-58dbf203beae.e5ee5a0cdcd5f245083c08c4a7fd074a.jpeg'], aisle: 'F6', storeId: 'store1', storeName: 'Main Store' },
  { type: 'onion', name: 'Yellow Onions', brand: 'Fresh Farms', count: 1, price: 2, image: ['https://images.unsplash.com/photo-1618512496249-0b7226aa1f0a?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'garlic', name: 'Fresh Garlic', brand: 'Fresh Farms', count: 1, price: 2, image: ['https://images.unsplash.com/photo-1607613009820-a29f7bb81c10?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'lettuce', name: 'Iceberg Lettuce', brand: 'Fresh Farms', count: 1, price: 3, image: ['https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'carrot', name: 'Baby Carrots', brand: 'Dole', count: 1, price: 3, image: ['https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'potato', name: 'Russet Potatoes', brand: 'Dole', count: 1, price: 4, image: ['https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?w=400'], aisle: 'B2', storeId: 'store1', storeName: 'Main Store' },
  { type: 'orange', name: 'Navel Oranges', brand: 'Dole', count: 1, price: 4, image: ['https://images.unsplash.com/photo-1580052614034-c55d20bfee3b?w=400'], aisle: 'A1', storeId: 'store1', storeName: 'Main Store' },
  { type: 'strawberry', name: 'Fresh Strawberries', brand: 'Dole', count: 1, price: 6, image: ['https://images.unsplash.com/photo-1464965911861-746a04b4bca6?w=400'], aisle: 'A1', storeId: 'store1', storeName: 'Main Store' },
  { type: 'butter', name: 'Salted Butter', brand: 'Organic Valley', count: 1, price: 5, image: ['https://sallysbakingaddiction.com/wp-content/uploads/2016/06/salted-vs-unsalted-butter-2.jpg'], aisle: 'C3', storeId: 'store1', storeName: 'Main Store' },
  { type: 'eggs', name: 'Large Eggs', brand: 'Organic Valley', count: 1, price: 5, image: ['https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=400'], aisle: 'C3', storeId: 'store1', storeName: 'Main Store' },
];

// Add slugs to product data
const productData = productDataRaw.map(product => ({
  ...product,
  typeSlug: createSlug(product.type),
  nameSlug: createSlug(product.name),
  brandSlug: createSlug(product.brand)
}));

async function seed() {
  try {
    // Connect to single database for all services
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');
    
    // Define Cart schema for clearing
    const CartSchema = new Schema({
      userId: { type: String, required: true },
      products: [{
        productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
        quantity: { type: Number, required: true, default: 1 }
      }],
      eta: { type: Number, required: true, default: 0 }
    }, { timestamps: true });

    // Create models on the same connection
    const ProductModel = mongoose.model('Product', ProductSchema);
    const RecipeModel = mongoose.model('Recipe', RecipeSchema);
    const UserNotificationModel = mongoose.model('UserNotification', UserNotificationSchema);
    const DiscountModel = mongoose.model('Discount', DiscountSchema);
    const BrandPromotionModel = mongoose.model('BrandPromotion', BrandPromotionSchema);
    const CartModel = mongoose.model('Cart', CartSchema);
    
    // Define FrequentlyBought schema for clearing and seeding
    const FrequentlyBoughtSchema = new Schema({
      productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
      priority: { type: String, enum: ['high', 'normal'], default: 'normal' },
      expiresAt: { type: Date }
    }, { timestamps: true });
    const FrequentlyBoughtModel = mongoose.model('FrequentlyBought', FrequentlyBoughtSchema);

    // Clear existing data - RESET ENTIRE DATABASE
    console.log('Clearing existing data...');
    await Promise.all([
      ProductModel.deleteMany({}),
      RecipeModel.deleteMany({}),
      UserNotificationModel.deleteMany({}),
      DiscountModel.deleteMany({}),
      BrandPromotionModel.deleteMany({}),
      CartModel.deleteMany({}), // Clear all carts
      FrequentlyBoughtModel.deleteMany({}), // Clear frequently bought
    ]);
    console.log('✅ All collections cleared');

    // Create products
    console.log('Creating products...');
    const products = await ProductModel.insertMany(productData);
    console.log(`Created ${products.length} products`);

    // Create 5 recipes with overlapping products
    // NOTE: Products with multiple brands:
    // 1. Yellow Banana: Dole (index 0 - IN RECIPES) vs Chiquita (index 1 - will replace when promotion created)
    // 2. Red Pepper: Fresh Farms (index 4 - IN RECIPES) vs Dole (index 5 - will replace when promotion created)
    
    // Recipe 1: Pancakes (banana, milk, bread, eggs, butter)
    const recipe1Products = [
      products[0]._id, // banana Dole (yellow banana) - ORIGINAL BRAND
      products[8]._id, // milk Organic Valley (whole milk)
      products[11]._id, // bread Wonder Bread (white bread)
      products[25]._id, // eggs Organic Valley (large eggs)
      products[24]._id, // butter Organic Valley (salted butter)
    ];

    // Recipe 2: Caesar Salad (lettuce, tomato, onion, carrot, cheese)
    const recipe2Products = [
      products[19]._id, // lettuce Fresh Farms (iceberg lettuce)
      products[7]._id, // tomato Fresh Farms (cherry tomato)
      products[17]._id, // onion Fresh Farms (yellow onion)
      products[20]._id, // carrot Dole (baby carrots)
      products[9]._id, // cheese Organic Valley (cheddar cheese)
    ];

    // Recipe 3: Chicken Tikka Masala (red pepper, chicken, rice, onion, garlic)
    const recipe3Products = [
      products[4]._id, // red pepper Fresh Farms (red pepper) - ORIGINAL BRAND
      products[13]._id, // chicken Tyson (chicken breast)
      products[15]._id, // rice Uncle Ben's (jasmine rice)
      products[17]._id, // onion Fresh Farms (yellow onion)
      products[18]._id, // garlic Fresh Farms (fresh garlic)
      products[6]._id, // halepino Fresh Farms (halepino)
    ];

    // Recipe 4: Fruit Salad (banana, apple, orange, strawberry, yogurt)
    const recipe4Products = [
      products[0]._id, // banana Dole (yellow banana) - ORIGINAL BRAND
      products[3]._id, // apple Dole (red apple)
      products[22]._id, // orange Dole (navel orange)
      products[23]._id, // strawberry Dole (fresh strawberries)
      products[10]._id, // yogurt Organic Valley (greek yogurt)
    ];

    // Recipe 5: Spaghetti Bolognese (pasta, tomato, cheese, onion, garlic, beef)
    const recipe5Products = [
      products[16]._id, // pasta Barilla (spaghetti)
      products[7]._id, // tomato Fresh Farms (cherry tomato)
      products[9]._id, // cheese Organic Valley (cheddar cheese)
      products[17]._id, // onion Fresh Farms (yellow onion)
      products[18]._id, // garlic Fresh Farms (fresh garlic)
      products[14]._id, // beef Tyson (ground beef)
    ];

    const recipeData = [
      { 
        name: 'Pancakes', 
        images: [
          'https://www.inspiredtaste.net/wp-content/uploads/2025/07/Pancake-Recipe-1.jpg',
          'https://www.tasteofhome.com/wp-content/uploads/2024/09/Buttermilk-Pancakes-TOHVP24_33639_MF_08_15_1.jpg',
          'https://hips.hearstapps.com/hmg-prod/images/best-homemade-pancakes-index-640775a2dbad8.jpg?crop=0.6667877686951256xw:1xh;center,top&resize=1200:*'
        ],
        products: recipe1Products 
      },
      { 
        name: 'Caesar Salad', 
        images: [
          'https://cdn.loveandlemons.com/wp-content/uploads/2024/12/caesar-salad.jpg',
          'https://damndelicious.net/wp-content/uploads/2023/01/220905_DD_Chx-Caesar-Salad_051.jpg',
          'https://bakerbynature.com/wp-content/uploads/2025/01/Caesar-Salad-9.jpg'
        ],
        products: recipe2Products 
      },
      { 
        name: 'Chicken Tikka Masala', 
        images: [
          'https://www.indianhealthyrecipes.com/wp-content/uploads/2022/06/chicken-tikka-masala.jpg',
          'https://bellyfull.net/wp-content/uploads/2021/05/Chicken-Tikka-Masala-blog.jpg',
          'https://sizzlingpots.com/wp-content/uploads/2020/08/Chicken-Tikka-Masala-scaled.jpg'
        ],
        products: recipe3Products 
      },
      { 
        name: 'Fruit Salad', 
        images: [
          'https://cdn.loveandlemons.com/wp-content/uploads/2025/06/fruit-salad.jpg',
          'https://www.modernhoney.com/wp-content/uploads/2023/05/Fruit-Salad-7.jpg',
          'https://www.hipmamasplace.com/wp-content/uploads/2021/06/199259152_166663622165057_6223652316946896551_n.jpg'
        ],
        products: recipe4Products 
      },
      { 
        name: 'Spaghetti Bolognese', 
        images: [
          'https://www.recipetineats.com/tachyon/2018/07/Spaghetti-Bolognese.jpg',
          'https://www.preciouscore.com/wp-content/uploads/2024/06/Spaghetti-Bolognese-Chicken.jpg',
          'https://thecozyapron.com/wp-content/uploads/2019/05/spaghetti-bolognese_thecozyapron_1.jpg'
        ],
        products: recipe5Products 
      },
    ];

    console.log('Creating recipes...');
    const recipes = await RecipeModel.insertMany(recipeData);
    console.log(`Created ${recipes.length} recipes`);

    // Create notifications - empty for now, notifications will be created via API
    console.log('Skipping notifications (will be created via API)...');

    // Create discounts - empty for now, discounts will be created via API
    console.log('Skipping discounts (will be created via API)...');

    // Create brand promotions - empty for now, promotions will be created via API
    console.log('Skipping brand promotions (will be created via API)...');

    // Create default frequently bought products - only specific products
    console.log('Creating frequently bought products...');
    const frequentlyBoughtData: Array<{ productId: any; priority: string }> = [];
    
    // Only add these specific products to frequently bought:
    // Navel Oranges (index 22), Ground Beef (index 14), Salted Butter (index 24), 
    // Baby Carrots (index 20), Spaghetti Pasta (index 16)
    const frequentlyBoughtIndices = [22, 14, 24, 20, 16];
    
    frequentlyBoughtIndices.forEach((index) => {
      if (products[index]) {
        frequentlyBoughtData.push({
          productId: products[index]._id,
          priority: 'normal'
        });
      }
    });
    
    await FrequentlyBoughtModel.insertMany(frequentlyBoughtData);
    console.log(`Created ${frequentlyBoughtData.length} frequently bought products: Navel Oranges, Ground Beef, Salted Butter, Baby Carrots, Spaghetti Pasta`);

    console.log('✅ Seeding completed successfully!');
    
    // Close connection
    await mongoose.connection.close();
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seed();
