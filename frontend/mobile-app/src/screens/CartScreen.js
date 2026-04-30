import React, { useEffect, useState } from 'react';
import { View, Text, Button, FlatList, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { api } from '../config/api';

export default function CartScreen({ navigation }) {
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedAisles, setExpandedAisles] = useState({});
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'route'

  useEffect(() => {
    loadCart();
  }, []);

  const loadCart = async () => {
    try {
      const data = await api.getCart();
      console.log('Cart data:', JSON.stringify(data, null, 2));
      setCart(data);
    } catch (error) {
      console.error('Error loading cart:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Loading cart...</Text>
      </View>
    );
  }

  if (!cart) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <Text>Cart is empty</Text>
      </View>
    );
  }

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCart();
    setRefreshing(false);
  };

  const totalItems = cart.products?.reduce((sum, item) => sum + (item.quantity || 1), 0) || 0;
  const totalPrice = cart.products?.reduce((sum, item) => {
    const product = item.productId;
    if (!product) return sum;
    return sum + (product.price * (item.quantity || 1));
  }, 0) || 0;

  // Group products by aisle
  const productsByAisle = {};
  (cart.products || []).forEach((item) => {
    const product = item.productId;
    if (!product || !product.aisle) return;
    
    if (!productsByAisle[product.aisle]) {
      productsByAisle[product.aisle] = [];
    }
    productsByAisle[product.aisle].push(item);
  });

  // Sort aisles (assuming format like A1, A2, B1, B2, etc.)
  const sortedAisles = Object.keys(productsByAisle).sort((a, b) => {
    const aMatch = a.match(/([A-Z]+)(\d+)/);
    const bMatch = b.match(/([A-Z]+)(\d+)/);
    if (!aMatch || !bMatch) return a.localeCompare(b);
    if (aMatch[1] !== bMatch[1]) return aMatch[1].localeCompare(bMatch[1]);
    return parseInt(aMatch[2]) - parseInt(bMatch[2]);
  });

  const toggleAisle = (aisle) => {
    setExpandedAisles((prev) => ({
      ...prev,
      [aisle]: !prev[aisle]
    }));
  };

  const renderRouteView = () => {
    return (
      <View>
        <Text style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' }}>
          Shopping Route
        </Text>
        {sortedAisles.map((aisle, index) => {
          const isExpanded = expandedAisles[aisle];
          const aisleProducts = productsByAisle[aisle];
          const aisleItemCount = aisleProducts.reduce((sum, item) => sum + (item.quantity || 1), 0);
          
          return (
            <View key={aisle} style={{ marginBottom: 15 }}>
              {/* Aisle Node */}
              <TouchableOpacity
                onPress={() => toggleAisle(aisle)}
                style={{
                  padding: 15,
                  backgroundColor: isExpanded ? '#007AFF' : '#4CAF50',
                  borderRadius: 10,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.25,
                  shadowRadius: 3.84,
                  elevation: 5,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: 'white' }}>
                    Aisle {aisle}
                  </Text>
                  <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.9)', marginTop: 4 }}>
                    {aisleItemCount} item{aisleItemCount !== 1 ? 's' : ''}
                  </Text>
                </View>
                <Text style={{ fontSize: 20, color: 'white', fontWeight: 'bold' }}>
                  {isExpanded ? '−' : '+'}
                </Text>
              </TouchableOpacity>

              {/* Connection Line (except for last aisle) */}
              {index < sortedAisles.length - 1 && (
                <View style={{ alignItems: 'center', marginVertical: 5 }}>
                  <View style={{ width: 3, height: 20, backgroundColor: '#007AFF' }} />
                </View>
              )}

              {/* Expanded Products */}
              {isExpanded && (
                <View style={{ marginTop: 10, marginLeft: 10, borderLeftWidth: 3, borderLeftColor: '#007AFF', paddingLeft: 15 }}>
                  {aisleProducts.map((item, itemIndex) => {
                    const product = item.productId;
                    if (!product) return null;
                    
                    return (
                      <View
                        key={item._id ? item._id.toString() : `aisle-${aisle}-item-${itemIndex}`}
                        style={{
                          padding: 12,
                          marginBottom: 8,
                          backgroundColor: '#f5f5f5',
                          borderRadius: 8,
                          borderLeftWidth: 4,
                          borderLeftColor: '#4CAF50',
                        }}
                      >
                        <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{product.name}</Text>
                        <Text style={{ color: '#666', marginTop: 4 }}>
                          {product.brand} - {product.type}
                        </Text>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                          <Text style={{ color: '#666' }}>Qty: {item.quantity}</Text>
                          <Text style={{ fontWeight: 'bold' }}>${product.price} each</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  };

  const renderListView = () => {
    return (
      <View>
        {(cart.products || []).map((item, index) => {
          const product = item.productId;
          if (!product) {
            return null;
          }
          
          return (
            <View key={item._id ? item._id.toString() : `cart-item-${index}`} style={{ padding: 15, marginBottom: 10, backgroundColor: '#f0f0f0', borderRadius: 5 }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{product.name}</Text>
              <Text>{product.brand} - {product.type}</Text>
              <Text style={{ color: '#007AFF', fontWeight: 'bold', marginTop: 5 }}>
                Aisle: {product.aisle || 'N/A'}
              </Text>
              <Text>Quantity: {item.quantity}</Text>
              <Text>Price: ${product.price} each</Text>
            </View>
          );
        })}
      </View>
    );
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
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Cart</Text>
      
      <View style={{ marginBottom: 20, padding: 15, backgroundColor: '#e0e0e0', borderRadius: 5 }}>
        <Text style={{ fontSize: 18, fontWeight: 'bold' }}>
          Total Items: {totalItems} (${totalPrice.toFixed(2)})
        </Text>
        <Text style={{ fontSize: 18, fontWeight: 'bold', marginTop: 5 }}>
          ETA: {cart.eta} minutes
        </Text>
      </View>

      {/* View Mode Toggle */}
      <View style={{ flexDirection: 'row', marginBottom: 20, gap: 10 }}>
        <TouchableOpacity
          onPress={() => setViewMode('list')}
          style={{
            flex: 1,
            padding: 12,
            backgroundColor: viewMode === 'list' ? '#007AFF' : '#e0e0e0',
            borderRadius: 8,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: viewMode === 'list' ? 'white' : 'black', fontWeight: 'bold' }}>
            List View
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setViewMode('route')}
          style={{
            flex: 1,
            padding: 12,
            backgroundColor: viewMode === 'route' ? '#007AFF' : '#e0e0e0',
            borderRadius: 8,
            alignItems: 'center',
          }}
        >
          <Text style={{ color: viewMode === 'route' ? 'white' : 'black', fontWeight: 'bold' }}>
            Route View
          </Text>
        </TouchableOpacity>
      </View>

      {viewMode === 'route' ? renderRouteView() : renderListView()}
    </ScrollView>
  );
}

