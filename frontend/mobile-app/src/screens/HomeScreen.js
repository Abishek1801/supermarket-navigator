import React, { useEffect, useState } from 'react';
import { View, Text, Button, ScrollView, RefreshControl, TouchableOpacity, Modal, StyleSheet, Dimensions } from 'react-native';
import { api } from '../config/api';

const { width, height } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const [notifications, setNotifications] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  useEffect(() => {
    loadNotifications();
    // Poll for notifications every 30 seconds
    const interval = setInterval(loadNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadNotifications = async () => {
    try {
      const data = await api.getNotifications();
      if (Array.isArray(data)) {
        setNotifications(data);
      } else {
        setNotifications([]);
      }
      // Notifications are NOT deleted here - only when user views them
    } catch (error) {
      console.error('Error loading notifications:', error);
      // Set empty array on error to prevent UI issues
      setNotifications([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleAddToCart = async (productId) => {
    try {
      await api.addToCart(productId, 1);
      await api.markNotificationsViewed(); // Mark notifications as viewed
      alert('Added to cart!');
      await loadNotifications(); // Reload to remove notification
    } catch (error) {
      console.error('Error adding to cart:', error);
      alert('Failed to add to cart');
    }
  };

  const handleRepeatOrder = async (productIds) => {
    try {
      await api.repeatOrder(productIds);
      await api.markNotificationsViewed(); // Mark notifications as viewed
      alert('Items added to cart!');
      await loadNotifications(); // Reload to remove notification
    } catch (error) {
      console.error('Error repeating order:', error);
      alert('Failed to add items to cart');
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 20 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#007AFF"
            colors={['#007AFF']}
          />
        }
      >
        <Text style={{ fontSize: 24, marginBottom: 20 }}>Hello User 1</Text>
        
        <View style={{ marginBottom: 20 }}>
          <Button
            title="Search Products"
            onPress={() => navigation.navigate('Search')}
          />
        </View>
        
        <View style={{ marginBottom: 20 }}>
          <Button
            title="View Recipes"
            onPress={() => navigation.navigate('Recipes')}
          />
        </View>
        
        <View style={{ marginBottom: 20 }}>
          <Button
            title="View Cart"
            onPress={() => navigation.navigate('Cart')}
          />
        </View>
      </ScrollView>

      {/* Notification Dot */}
      {notifications.length > 0 && (
        <TouchableOpacity
          style={styles.notificationDot}
          onPress={() => setShowNotificationModal(true)}
        >
          <View style={styles.dotBadge}>
            <Text style={styles.dotBadgeText}>{notifications.length}</Text>
          </View>
        </TouchableOpacity>
      )}

      {/* Notification Modal */}
      <Modal
        visible={showNotificationModal}
        transparent={true}
        animationType="slide"
        onRequestClose={async () => {
          // Mark all notifications as viewed when modal is closed
          try {
            await api.markNotificationsViewed();
            await loadNotifications(); // Reload to update notification count
          } catch (error) {
            console.error('Error marking notifications viewed:', error);
          }
          setShowNotificationModal(false);
        }}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={async () => {
            // Mark all notifications as viewed when clicking outside
            try {
              await api.markNotificationsViewed();
              await loadNotifications(); // Reload to update notification count
            } catch (error) {
              console.error('Error marking notifications viewed:', error);
            }
            setShowNotificationModal(false);
          }}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifications</Text>
              <TouchableOpacity
                onPress={async () => {
                  // Mark all notifications as viewed when closing
                  try {
                    await api.markNotificationsViewed();
                    await loadNotifications(); // Reload to update notification count
                  } catch (error) {
                    console.error('Error marking notifications viewed:', error);
                  }
                  setShowNotificationModal(false);
                }}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.notificationsList}>
              {notifications.length === 0 ? (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Text>No new notifications</Text>
                </View>
              ) : (
                notifications.map((notif) => (
                  <View key={notif._id} style={styles.notificationItem}>
            {notif.notificationType === 'discount' ? (
              <>
                <Text style={styles.notificationTitle}>
                  {notif.name} - {notif.brand}
                </Text>
                {notif.message ? (
                  <Text style={styles.notificationText}>
                    {notif.message}
                  </Text>
                ) : (
                  <Text style={styles.notificationText}>
                    Original: ${notif.originalPrice} | Now: ${notif.price}
                  </Text>
                )}
                {notif.message ? (
                  // Product is already in cart - show "See Cart" button
                  <TouchableOpacity
                    style={[styles.actionButton, styles.seeCartButton]}
                    onPress={async () => {
                      try {
                        await api.markNotificationsViewed(); // Mark notifications as viewed
                        await loadNotifications(); // Reload to update notification count
                      } catch (error) {
                        console.error('Error marking notifications viewed:', error);
                      }
                      setShowNotificationModal(false);
                      navigation.navigate('Cart');
                    }}
                  >
                    <Text style={styles.actionButtonText}>See Cart</Text>
                  </TouchableOpacity>
                ) : (
                  // Product not in cart - show "Add to Cart" button
                  <TouchableOpacity
                    style={styles.actionButton}
                    onPress={() => {
                      if (notif.productId) {
                        handleAddToCart(notif.productId);
                        setShowNotificationModal(false);
                      } else {
                        alert('Product ID not available');
                      }
                    }}
                  >
                    <Text style={styles.actionButtonText}>Add to Cart</Text>
                  </TouchableOpacity>
                )}
              </>
            ) : notif.notificationType === 'repeat_order' ? (
                      <>
                        <Text style={styles.notificationTitle}>
                          {notif.message || 'Last week you bought these items'}
                        </Text>
                        {notif.productIds && notif.productIds.length > 0 && (
                          <View style={styles.productList}>
                            {notif.productIds.map((product, idx) => (
                              <Text key={product._id || idx} style={styles.productItem}>
                                • {product.name} - {product.brand}
                              </Text>
                            ))}
                          </View>
                        )}
                        <TouchableOpacity
                          style={[styles.actionButton, styles.repeatOrderButton]}
                          onPress={() => {
                            if (notif.productIds && notif.productIds.length > 0) {
                              const productIds = notif.productIds.map(p => p._id || p);
                              handleRepeatOrder(productIds);
                              setShowNotificationModal(false);
                            } else {
                              alert('No products to add');
                            }
                          }}
                        >
                          <Text style={styles.actionButtonText}>Repeat Order</Text>
                        </TouchableOpacity>
                      </>
                    ) : (
                      <Text>Unknown notification type</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  notificationDot: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  dotBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  dotBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.7,
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 24,
    color: '#666',
  },
  notificationsList: {
    padding: 20,
  },
  notificationItem: {
    marginBottom: 15,
    padding: 15,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
  },
  notificationTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 5,
  },
  notificationText: {
    marginBottom: 10,
    color: '#666',
  },
  productList: {
    marginBottom: 10,
  },
  productItem: {
    color: '#666',
    marginBottom: 2,
  },
  actionButton: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  repeatOrderButton: {
    backgroundColor: '#28a745',
  },
  seeCartButton: {
    backgroundColor: '#6c757d',
  },
  actionButtonText: {
    color: 'white',
    textAlign: 'center',
    fontWeight: 'bold',
  },
});

