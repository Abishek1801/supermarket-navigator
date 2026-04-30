// For physical device: Use your computer's IP address (e.g., 'http://YOUR_IP:3001')
// For iOS Simulator: Use 'http://localhost:3001'
// For Android Emulator: Use 'http://10.0.2.2:3001'
// Set this via environment variable or update manually for your setup
const API_BASE_URL = process.env.REACT_NATIVE_API_URL || 'http://localhost:3001';

export const api = {
  getNotifications: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/get-notification`);
      if (!response.ok) {
        // Silently return empty array on HTTP error
        return [];
      }
      return await response.json();
    } catch (error) {
      // Silently return empty array on network error - don't log to avoid console spam
      return [];
    }
  },
  
  markNotificationRead: async (notificationId) => {
    const response = await fetch(`${API_BASE_URL}/user-notification-read`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId })
    });
    return response.json();
  },
  
  searchProducts: async (query) => {
    const response = await fetch(`${API_BASE_URL}/search-product?q=${encodeURIComponent(query)}`);
    return response.json();
  },
  
  addToCart: async (productId, quantity = 1) => {
    const response = await fetch(`${API_BASE_URL}/add-to-cart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity })
    });
    return response.json();
  },
  
  getCart: async () => {
    const response = await fetch(`${API_BASE_URL}/get-cart`);
    return response.json();
  },
  
  getRecipes: async () => {
    const response = await fetch(`${API_BASE_URL}/recipe`);
    return response.json();
  },
  
  getFrequentlyBought: async () => {
    const response = await fetch(`${API_BASE_URL}/frequently-bought`);
    return response.json();
  },
  
  repeatOrder: async (productIds) => {
    const response = await fetch(`${API_BASE_URL}/repeat-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productIds })
    });
    return response.json();
  },
  
  markNotificationsViewed: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/mark-notifications-viewed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Network error marking notifications viewed:', error);
      // Return success even on error to prevent UI issues
      return { success: true, deletedCount: 0 };
    }
  },
  
  updateCartQuantity: async (productId, quantity) => {
    const response = await fetch(`${API_BASE_URL}/update-cart-quantity`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity })
    });
    return response.json();
  }
};

