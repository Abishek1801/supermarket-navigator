import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Button, FlatList, TouchableOpacity, ScrollView, RefreshControl, Image, Dimensions } from 'react-native';
import { api } from '../config/api';

const { width } = Dimensions.get('window');

export default function SearchScreen({ navigation }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState({});
  const scrollViewRefs = useRef({});
  const [frequentlyBought, setFrequentlyBought] = useState([]);
  const [cart, setCart] = useState(null);

  const handleSearchChange = async (text) => {
    setSearchQuery(text);
    
    if (text.length < 2) {
      setSearchResults([]);
      setShowSuggestions(false);
      return;
    }
    
    try {
      const data = await api.searchProducts(text);
      setSearchResults(data.slice(0, 5)); // Show top 5 suggestions
      setShowSuggestions(true);
    } catch (error) {
      console.error('Error searching products:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    setShowSuggestions(false);
    try {
      const data = await api.searchProducts(searchQuery);
      setProducts(data);
      // Initialize image indices
      const indices = {};
      data.forEach((product) => {
        if (product.image && product.image.length > 0) {
          indices[product._id] = 0;
        }
      });
      setCurrentImageIndex(indices);
    } catch (error) {
      console.error('Error searching products:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestion = (product) => {
    setSearchQuery(product.name);
    setShowSuggestions(false);
    setProducts([product]);
    setCurrentImageIndex({ [product._id]: 0 });
  };


  const handleUpdateQuantity = async (productId, newQuantity) => {
    try {
      await api.updateCartQuantity(productId, newQuantity);
      await loadCart(); // Reload cart to update quantities
    } catch (error) {
      console.error('Error updating cart quantity:', error);
      alert('Failed to update cart');
    }
  };

  const handleIncreaseQuantity = async (productId) => {
    const currentQty = getProductQuantity(productId);
    await handleUpdateQuantity(productId, currentQty + 1);
  };

  const handleDecreaseQuantity = async (productId) => {
    const currentQty = getProductQuantity(productId);
    if (currentQty > 0) {
      await handleUpdateQuantity(productId, currentQty - 1);
    }
  };

  const loadCart = async () => {
    try {
      const cartData = await api.getCart();
      setCart(cartData);
    } catch (error) {
      console.error('Error loading cart:', error);
    }
  };

  const getProductQuantity = (productId) => {
    if (!cart || !cart.products) return 0;
    const cartItem = cart.products.find(item => {
      const id = item.productId?._id || item.productId;
      return id?.toString() === productId.toString();
    });
    return cartItem ? cartItem.quantity : 0;
  };

  const loadFrequentlyBought = async () => {
    try {
      const data = await api.getFrequentlyBought();
      setFrequentlyBought(data);
      // Initialize image indices for frequently bought
      const indices = {};
      data.forEach((product) => {
        if (product.image && product.image.length > 0) {
          indices[product._id] = 0;
        }
      });
      setCurrentImageIndex((prev) => ({ ...prev, ...indices }));
    } catch (error) {
      console.error('Error loading frequently bought:', error);
    }
  };

  useEffect(() => {
    loadFrequentlyBought();
    loadCart();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      setProducts([]);
      setSearchQuery('');
      await loadFrequentlyBought();
      await loadCart();
    } catch (error) {
      console.error('Error refreshing:', error);
    } finally {
      setRefreshing(false);
    }
  };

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
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Search Products</Text>
      
      {/* Search Bar */}
      <View style={{ marginBottom: 20, position: 'relative' }}>
        <View style={{ flexDirection: 'row' }}>
          <TextInput
            style={{ flex: 1, borderWidth: 1, padding: 10, marginRight: 10, borderRadius: 5 }}
            placeholder="Search products..."
            value={searchQuery}
            onChangeText={handleSearchChange}
            onSubmitEditing={handleSearch}
          />
          <Button title="Search" onPress={handleSearch} />
        </View>
        
        {showSuggestions && searchResults.length > 0 && (
          <View style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            backgroundColor: 'white',
            borderWidth: 1,
            borderColor: '#ccc',
            borderRadius: 5,
            marginTop: 5,
            zIndex: 1000,
            maxHeight: 200,
            overflow: 'hidden',
            elevation: 5,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 3.84
          }}>
            {searchResults.map((item) => (
              <TouchableOpacity
                key={item._id}
                onPress={() => handleSelectSuggestion(item)}
                style={{ padding: 10, borderBottomWidth: 1, borderBottomColor: '#eee', flexDirection: 'row', alignItems: 'center' }}
              >
                {item.image && item.image.length > 0 && (
                  <Image 
                    source={{ uri: item.image[0] }} 
                    style={{ width: 40, height: 40, borderRadius: 5, marginRight: 10 }}
                    resizeMode="cover"
                  />
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: 'bold' }}>{item.name}</Text>
                  <Text style={{ fontSize: 12, color: '#666' }}>{item.brand} - ${item.price}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
      
      {/* Frequently Bought Section */}
      {frequentlyBought.length > 0 && products.length === 0 && (
        <View style={{ marginBottom: 30 }}>
          <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 15 }}>Frequently Bought</Text>
          {frequentlyBought.map((item) => (
            <View key={item._id} style={{ padding: 15, marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#ccc' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {item.image && item.image.length > 0 ? (
                  <View style={{ width: 80, height: 80, marginRight: 15, position: 'relative' }}>
                    <ScrollView
                      ref={(ref) => scrollViewRefs.current[item._id] = ref}
                      horizontal
                      pagingEnabled
                      showsHorizontalScrollIndicator={false}
                      scrollEnabled={true}
                      onScroll={(event) => {
                        const offsetX = event.nativeEvent.contentOffset.x;
                        const index = Math.round(offsetX / 80);
                        setCurrentImageIndex((prev) => ({ ...prev, [item._id]: index }));
                      }}
                      scrollEventThrottle={16}
                      style={{ width: 80, height: 80 }}
                    >
                      {item.image.map((imageUri, imgIdx) => (
                        <Image 
                          key={imgIdx}
                          source={{ uri: imageUri }} 
                          style={{ width: 80, height: 80, borderRadius: 5 }}
                          resizeMode="cover"
                        />
                      ))}
                    </ScrollView>
                    {item.image.length > 1 && (
                      <View style={{ position: 'absolute', bottom: 5, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
                        {item.image.map((_, dotIdx) => (
                          <View
                            key={dotIdx}
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 3,
                              backgroundColor: (currentImageIndex[item._id] || 0) === dotIdx ? '#007AFF' : 'rgba(255,255,255,0.5)',
                              marginHorizontal: 2
                            }}
                          />
                        ))}
                      </View>
                    )}
                  </View>
                ) : null}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{item.name}</Text>
                  <Text style={{ color: '#666' }}>{item.brand} - {item.type}</Text>
                  <Text style={{ fontSize: 16, fontWeight: 'bold', marginTop: 5 }}>${item.price}</Text>
                </View>
                {getProductQuantity(item._id) > 0 ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 10 }}>
                    <TouchableOpacity
                      style={{ 
                        width: 35, 
                        height: 35, 
                        borderRadius: 17.5, 
                        backgroundColor: '#FF3B30', 
                        justifyContent: 'center', 
                        alignItems: 'center'
                      }}
                      onPress={() => handleDecreaseQuantity(item._id)}
                    >
                      <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>-</Text>
                    </TouchableOpacity>
                    <Text style={{ marginHorizontal: 12, fontSize: 18, fontWeight: 'bold', minWidth: 25, textAlign: 'center' }}>
                      {getProductQuantity(item._id)}
                    </Text>
                    <TouchableOpacity
                      style={{ 
                        width: 35, 
                        height: 35, 
                        borderRadius: 17.5, 
                        backgroundColor: '#007AFF', 
                        justifyContent: 'center', 
                        alignItems: 'center'
                      }}
                      onPress={() => handleIncreaseQuantity(item._id)}
                    >
                      <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>+</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={{ 
                      width: 40, 
                      height: 40, 
                      borderRadius: 20, 
                      backgroundColor: '#007AFF', 
                      justifyContent: 'center', 
                      alignItems: 'center',
                      marginLeft: 10
                    }}
                    onPress={() => handleIncreaseQuantity(item._id)}
                  >
                    <Text style={{ color: 'white', fontSize: 24, fontWeight: 'bold' }}>+</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ))}
        </View>
      )}
      
      {loading && <Text>Loading...</Text>}
      
      {products.map((item) => (
        <View key={item._id} style={{ padding: 15, marginBottom: 10, borderBottomWidth: 1, borderBottomColor: '#ccc' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {item.image && item.image.length > 0 ? (
              <View style={{ width: 80, height: 80, marginRight: 15, position: 'relative' }}>
                <ScrollView
                  ref={(ref) => scrollViewRefs.current[item._id] = ref}
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  scrollEnabled={true}
                  onScroll={(event) => {
                    const offsetX = event.nativeEvent.contentOffset.x;
                    const index = Math.round(offsetX / 80);
                    setCurrentImageIndex((prev) => ({ ...prev, [item._id]: index }));
                  }}
                  scrollEventThrottle={16}
                  style={{ width: 80, height: 80 }}
                >
                  {item.image.map((imageUri, imgIdx) => (
                    <Image 
                      key={imgIdx}
                      source={{ uri: imageUri }} 
                      style={{ width: 80, height: 80, borderRadius: 5 }}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
                {item.image.length > 1 && (
                  <View style={{ position: 'absolute', bottom: 5, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 4 }}>
                    {item.image.map((_, dotIdx) => (
                      <View
                        key={dotIdx}
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: 3,
                          backgroundColor: (currentImageIndex[item._id] || 0) === dotIdx ? '#007AFF' : 'rgba(255,255,255,0.5)',
                          marginHorizontal: 2
                        }}
                      />
                    ))}
                  </View>
                )}
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{item.name}</Text>
              <Text style={{ color: '#666' }}>{item.brand} - {item.type}</Text>
              <Text style={{ fontSize: 16, fontWeight: 'bold', marginTop: 5 }}>${item.price}</Text>
            </View>
            {getProductQuantity(item._id) > 0 ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 10 }}>
                <TouchableOpacity
                  style={{ 
                    width: 35, 
                    height: 35, 
                    borderRadius: 17.5, 
                    backgroundColor: '#FF3B30', 
                    justifyContent: 'center', 
                    alignItems: 'center'
                  }}
                  onPress={() => handleDecreaseQuantity(item._id)}
                >
                  <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>-</Text>
                </TouchableOpacity>
                <Text style={{ marginHorizontal: 12, fontSize: 18, fontWeight: 'bold', minWidth: 25, textAlign: 'center' }}>
                  {getProductQuantity(item._id)}
                </Text>
                <TouchableOpacity
                  style={{ 
                    width: 35, 
                    height: 35, 
                    borderRadius: 17.5, 
                    backgroundColor: '#007AFF', 
                    justifyContent: 'center', 
                    alignItems: 'center'
                  }}
                  onPress={() => handleIncreaseQuantity(item._id)}
                >
                  <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>+</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 20, 
                  backgroundColor: '#007AFF', 
                  justifyContent: 'center', 
                  alignItems: 'center',
                  marginLeft: 10
                }}
                onPress={() => handleIncreaseQuantity(item._id)}
              >
                <Text style={{ color: 'white', fontSize: 24, fontWeight: 'bold' }}>+</Text>
              </TouchableOpacity>
            )}
          </View>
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

