import React, { useEffect, useState, useRef } from 'react';
import { View, Text, Button, FlatList, TouchableOpacity, ScrollView, RefreshControl, Image, Dimensions } from 'react-native';
import { api } from '../config/api';

const { width } = Dimensions.get('window');

export default function RecipesScreen({ navigation }) {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState({});
  const scrollViewRefs = useRef({});

  useEffect(() => {
    loadRecipes();
  }, []);

  const loadRecipes = async () => {
    try {
      const data = await api.getRecipes();
      setRecipes(data);
      // Initialize image indices
      const indices = {};
      data.forEach((recipe) => {
        if (recipe.images && recipe.images.length > 0) {
          indices[recipe._id] = 0;
        }
      });
      setCurrentImageIndex(indices);
    } catch (error) {
      console.error('Error loading recipes:', error);
    } finally {
      setLoading(false);
    }
  };


  const handleAddIngredients = async (recipe) => {
    try {
      for (const productId of recipe.products) {
        await api.addToCart(productId, 1);
      }
      alert('All ingredients added to cart!');
    } catch (error) {
      console.error('Error adding ingredients:', error);
      alert('Failed to add ingredients');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecipes();
    setRefreshing(false);
  };

  if (loading && !refreshing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading recipes...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ padding: 20 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#007AFF"
        />
      }
    >
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Recipes</Text>
      
      {recipes.map((item, index) => (
        <View key={item._id} style={{ padding: 15, marginBottom: 15, backgroundColor: '#f0f0f0', borderRadius: 5 }}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 10 }}>
            {item.name || `Recipe ${index + 1}`}
          </Text>
          {item.images && item.images.length > 0 && (
            <View style={{ marginBottom: 10, position: 'relative' }}>
              <ScrollView 
                ref={(ref) => scrollViewRefs.current[item._id] = ref}
                horizontal 
                pagingEnabled 
                showsHorizontalScrollIndicator={false}
                scrollEnabled={true}
                onScroll={(event) => {
                  const offsetX = event.nativeEvent.contentOffset.x;
                  const index = Math.round(offsetX / (width - 70));
                  setCurrentImageIndex((prev) => ({ ...prev, [item._id]: index }));
                }}
                scrollEventThrottle={16}
              >
                {item.images.map((imageUri, imgIdx) => (
                  <Image 
                    key={imgIdx}
                    source={{ uri: imageUri }} 
                    style={{ width: width - 70, height: 200, borderRadius: 5 }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>
              {item.images.length > 1 && (
                <View style={{ position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
                  {item.images.map((_, dotIdx) => (
                    <View
                      key={dotIdx}
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: (currentImageIndex[item._id] || 0) === dotIdx ? '#007AFF' : 'rgba(255,255,255,0.5)',
                        marginHorizontal: 3
                      }}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
          <Text style={{ marginBottom: 10, fontWeight: 'bold' }}>Ingredients:</Text>
          {item.products && item.products.length > 0 ? (
            item.products.map((product, idx) => (
              <Text key={idx} style={{ marginLeft: 10, marginBottom: 5 }}>
                • {product.name} - {product.brand} (${product.price})
              </Text>
            ))
          ) : (
            <Text>No products loaded</Text>
          )}
          <TouchableOpacity
            style={{ marginTop: 10, backgroundColor: '#007AFF', padding: 10, borderRadius: 5 }}
            onPress={() => handleAddIngredients(item)}
          >
            <Text style={{ color: 'white', textAlign: 'center' }}>Add Ingredients</Text>
          </TouchableOpacity>
        </View>
      ))}
      
      <View style={{ marginTop: 20 }}>
        <Button
          title="Go to Cart"
          onPress={() => navigation.navigate('Cart')}
        />
      </View>
    </ScrollView>
  );
}

