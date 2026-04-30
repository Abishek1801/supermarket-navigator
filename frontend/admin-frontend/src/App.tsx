import React, { useState, useRef, useEffect } from 'react';
import './App.css';

// API endpoints - configure via environment variables
const API_BASE_ADMIN = process.env.REACT_APP_API_ADMIN || 'http://localhost:3003';
const API_BASE_RETAILER = process.env.REACT_APP_API_RETAILER || 'http://localhost:3002';
const API_BASE_CONSUMER = process.env.REACT_APP_API_CONSUMER || 'http://localhost:3001';

interface Product {
  _id: string;
  type: string;
  name: string;
  brand: string;
  price: number;
}

interface Promotion {
  _id: string;
  brand: string;
  type?: string;
  name?: string;
  promotionExpires: string;
}

interface DiscountItem {
  _id: string;
  type: string;
  name: string;
  brand: string;
  originalPrice: number;
  price: number;
}

function App() {
  const [activeSection, setActiveSection] = useState<'driver-ai' | 'retailer'>('driver-ai');
  const [brandPromotion, setBrandPromotion] = useState({ brand: '', promotionExpires: '', promotionType: 'brand' as 'brand' | 'product' });
  const [discount, setDiscount] = useState({ 
    type: '', 
    name: '', 
    brand: '', 
    originalPrice: '', 
    price: '' 
  });
  const [message, setMessage] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showResults, setShowResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  
  // Promotion search state
  const [promotionSearch, setPromotionSearch] = useState('');
  const [promotionResults, setPromotionResults] = useState<Product[]>([]);
  const [showPromotionResults, setShowPromotionResults] = useState(false);
  const promotionSearchRef = useRef<HTMLDivElement>(null);
  const [selectedPromotionProduct, setSelectedPromotionProduct] = useState<Product | null>(null);
  const [promotionPreview, setPromotionPreview] = useState<{ count: number; type: string; products?: Product[]; product?: Product } | null>(null);
  const [showPromotionConfirm, setShowPromotionConfirm] = useState(false);
  
  // Existing promotions and discounts
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [discounts, setDiscounts] = useState<DiscountItem[]>([]);

  useEffect(() => {
    loadPromotions();
    loadDiscounts();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
      if (promotionSearchRef.current && !promotionSearchRef.current.contains(event.target as Node)) {
        setShowPromotionResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadPromotions = async () => {
    try {
      const response = await fetch(`${API_BASE_ADMIN}/promotions`);
      const data = await response.json();
      setPromotions(data);
    } catch (error) {
      console.error('Error loading promotions:', error);
    }
  };

  const loadDiscounts = async () => {
    try {
      const response = await fetch(`${API_BASE_RETAILER}/discounts`);
      const data = await response.json();
      setDiscounts(data);
    } catch (error) {
      console.error('Error loading discounts:', error);
    }
  };

  const handlePromotionSearch = async (query: string) => {
    setPromotionSearch(query);
    if (query.length < 2) {
      setPromotionResults([]);
      setShowPromotionResults(false);
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_CONSUMER}/search-product?q=${encodeURIComponent(query)}`);
      const products = await response.json();
      setPromotionResults(products);
      setShowPromotionResults(true);
    } catch (error) {
      console.error('Error searching products:', error);
    }
  };

  const handleSelectPromotionProduct = async (product: Product) => {
    setSelectedPromotionProduct(product);
    setBrandPromotion({ ...brandPromotion, brand: product.brand, promotionType: 'product' });
    setPromotionSearch(`${product.name} - ${product.brand}`);
    setShowPromotionResults(false);
    setPromotionResults([]);
    
    // Get preview of how many products will be affected
    try {
      const response = await fetch(`${API_BASE_ADMIN}/promotion-preview?productId=${product._id}`);
      const preview = await response.json();
      setPromotionPreview(preview);
    } catch (error) {
      console.error('Error getting promotion preview:', error);
    }
  };

  const handlePromotionTypeChange = async (type: 'brand' | 'product') => {
    setBrandPromotion({ ...brandPromotion, promotionType: type, brand: '' });
    setSelectedPromotionProduct(null);
    setPromotionSearch('');
    setPromotionPreview(null);
    
    if (type === 'brand' && brandPromotion.brand) {
      // Get preview for brand
      try {
        const response = await fetch(`${API_BASE_ADMIN}/promotion-preview?brand=${encodeURIComponent(brandPromotion.brand)}`);
        const preview = await response.json();
        setPromotionPreview(preview);
      } catch (error) {
        console.error('Error getting promotion preview:', error);
      }
    }
  };

  const handleBrandChange = async (brand: string) => {
    setBrandPromotion({ ...brandPromotion, brand });
    
    // Search for brands/products that match the brand name
    if (brand.length >= 2) {
      try {
        const response = await fetch(`${API_BASE_CONSUMER}/search-product?q=${encodeURIComponent(brand)}`);
        const products = await response.json();
        // Get unique brands from search results
        const uniqueBrands = Array.from(new Set(products.map((p: Product) => p.brand)));
        setPromotionResults(products.slice(0, 10)); // Show first 10 results
        setShowPromotionResults(uniqueBrands.length > 0);
      } catch (error) {
        console.error('Error searching brands:', error);
      }
    } else {
      setPromotionResults([]);
      setShowPromotionResults(false);
    }
    
    // Get preview for brand if promotion type is brand
    if (brandPromotion.promotionType === 'brand' && brand.length >= 2) {
      try {
        const response = await fetch(`${API_BASE_ADMIN}/promotion-preview?brand=${encodeURIComponent(brand)}`);
        const preview = await response.json();
        setPromotionPreview(preview);
      } catch (error) {
        console.error('Error getting promotion preview:', error);
      }
    } else {
      setPromotionPreview(null);
    }
  };

  const handleCreateBrandPromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!promotionPreview) {
      setMessage('Please select a product or brand first');
      return;
    }
    
    // Show confirmation dialog
    setShowPromotionConfirm(true);
  };

  const confirmCreatePromotion = async () => {
    try {
      const body: any = {
        promotionExpires: brandPromotion.promotionExpires
      };
      
      if (brandPromotion.promotionType === 'product' && selectedPromotionProduct) {
        body.productId = selectedPromotionProduct._id;
      } else {
        body.brand = brandPromotion.brand;
      }
      
      const response = await fetch(`${API_BASE_ADMIN}/create-brand-promotion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      
      if (response.ok) {
        const result = await response.json();
        setMessage(`Promotion created successfully! ${result.productsAffected} product(s) added to frequently bought.`);
        setBrandPromotion({ brand: '', promotionExpires: '', promotionType: 'brand' });
        setPromotionSearch('');
        setSelectedPromotionProduct(null);
        setPromotionPreview(null);
        setShowPromotionConfirm(false);
        loadPromotions(); // Reload promotions list
      } else {
        const error = await response.json();
        setMessage(`Error: ${error.error}`);
        setShowPromotionConfirm(false);
      }
    } catch (error) {
      setMessage('Failed to create brand promotion');
      setShowPromotionConfirm(false);
    }
  };

  const handleProductSearch = async (query: string) => {
    setProductSearch(query);
    if (query.length < 2) {
      setProductResults([]);
      setShowResults(false);
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_CONSUMER}/search-product?q=${encodeURIComponent(query)}`);
      const products = await response.json();
      setProductResults(products);
      setShowResults(true);
    } catch (error) {
      console.error('Error searching products:', error);
    }
  };

  const handleSelectProduct = (product: Product) => {
    setSelectedProduct(product);
    setDiscount({
      type: product.type,
      name: product.name,
      brand: product.brand,
      originalPrice: product.price.toString(),
      price: ''
    });
    setProductSearch(`${product.name} - ${product.brand}`);
    setShowResults(false);
    setProductResults([]);
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      setMessage('Please select a product first');
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_RETAILER}/create-discount`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: discount.type,
          name: discount.name,
          brand: discount.brand,
          originalPrice: parseFloat(discount.originalPrice),
          price: parseFloat(discount.price)
        })
      });
      
      if (response.ok) {
        setMessage('Discount created successfully! Notifications sent to users with this product in cart.');
        setDiscount({ type: '', name: '', brand: '', originalPrice: '', price: '' });
        setSelectedProduct(null);
        setProductSearch('');
        loadDiscounts(); // Reload discounts list
      } else {
        const error = await response.json();
        setMessage(`Error: ${error.error}`);
      }
    } catch (error) {
      setMessage('Failed to create discount');
    }
  };

  return (
    <div className="App">
      <nav style={{ padding: '20px', borderBottom: '1px solid #ccc', marginBottom: '20px' }}>
        <button 
          onClick={() => setActiveSection('driver-ai')}
          style={{ 
            marginRight: '10px', 
            padding: '10px 20px',
            backgroundColor: activeSection === 'driver-ai' ? '#007AFF' : '#f0f0f0',
            color: activeSection === 'driver-ai' ? 'white' : 'black',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Driver AI Admin
        </button>
        <button 
          onClick={() => setActiveSection('retailer')}
          style={{ 
            padding: '10px 20px',
            backgroundColor: activeSection === 'retailer' ? '#007AFF' : '#f0f0f0',
            color: activeSection === 'retailer' ? 'white' : 'black',
            border: 'none',
            cursor: 'pointer'
          }}
        >
          Retailer Admin
        </button>
      </nav>

      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        {message && (
          <div style={{ 
            padding: '10px', 
            marginBottom: '20px', 
            backgroundColor: message.includes('Error') ? '#ffebee' : '#e8f5e9',
            borderRadius: '5px'
          }}>
            {message}
          </div>
        )}

        {activeSection === 'driver-ai' && (
          <div>
            <h2>Create Promotion</h2>
            
            {/* Existing Promotions */}
            {promotions.length > 0 && (
              <div style={{ marginBottom: 30, padding: 15, backgroundColor: '#f5f5f5', borderRadius: 5 }}>
                <h3 style={{ marginBottom: 10 }}>Existing Promotions</h3>
                {promotions.map((promo) => (
                  <div key={promo._id} style={{ padding: 10, marginBottom: 8, backgroundColor: 'white', borderRadius: 5 }}>
                    <div style={{ fontWeight: 'bold' }}>
                      {promo.name ? `${promo.name} - ${promo.brand}` : `Brand: ${promo.brand}`}
                    </div>
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      Expires: {new Date(promo.promotionExpires).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <form onSubmit={handleCreateBrandPromotion}>
              {/* Promotion Type Selection */}
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Promotion Type:</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => handlePromotionTypeChange('brand')}
                    style={{
                      flex: 1,
                      padding: '10px',
                      backgroundColor: brandPromotion.promotionType === 'brand' ? '#007AFF' : '#e0e0e0',
                      color: brandPromotion.promotionType === 'brand' ? 'white' : 'black',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    Entire Brand
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePromotionTypeChange('product')}
                    style={{
                      flex: 1,
                      padding: '10px',
                      backgroundColor: brandPromotion.promotionType === 'product' ? '#007AFF' : '#e0e0e0',
                      color: brandPromotion.promotionType === 'product' ? 'white' : 'black',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    Single Product
                  </button>
                </div>
              </div>
              {brandPromotion.promotionType === 'product' ? (
                <div ref={promotionSearchRef} style={{ marginBottom: '15px', position: 'relative' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Search Product:</label>
                  <input
                    type="text"
                    value={promotionSearch}
                    onChange={(e) => handlePromotionSearch(e.target.value)}
                    placeholder="Type to search products..."
                    style={{ width: '100%', padding: '8px', fontSize: '16px' }}
                  />
                  {showPromotionResults && promotionResults.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: 'white',
                      border: '1px solid #ccc',
                      borderRadius: '5px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      zIndex: 1000,
                      marginTop: '5px'
                    }}>
                      {promotionResults.map((product) => (
                        <div
                          key={product._id}
                          onClick={() => handleSelectPromotionProduct(product)}
                          style={{
                            padding: '10px',
                            cursor: 'pointer',
                            borderBottom: '1px solid #eee'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                        >
                          <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                          <div style={{ fontSize: '14px', color: '#666' }}>
                            {product.brand} - {product.type} - ${product.price}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedPromotionProduct && (
                    <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#e8f5e9', borderRadius: '5px' }}>
                      <div style={{ fontWeight: 'bold' }}>Selected: {selectedPromotionProduct.name}</div>
                      <div style={{ fontSize: '14px', color: '#666' }}>
                        {selectedPromotionProduct.brand} - {selectedPromotionProduct.type}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div ref={promotionSearchRef} style={{ marginBottom: '15px', position: 'relative' }}>
                  <label style={{ display: 'block', marginBottom: '5px' }}>Brand Name:</label>
                  <input
                    type="text"
                    value={brandPromotion.brand}
                    onChange={(e) => handleBrandChange(e.target.value)}
                    required
                    style={{ width: '100%', padding: '8px', fontSize: '16px' }}
                    placeholder="Type to search brands (e.g., Dole, Chiquita)"
                  />
                  {showPromotionResults && promotionResults.length > 0 && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      backgroundColor: 'white',
                      border: '1px solid #ccc',
                      borderRadius: '5px',
                      maxHeight: '200px',
                      overflowY: 'auto',
                      zIndex: 1000,
                      marginTop: '5px'
                    }}>
                      {Array.from(new Set(promotionResults.map((p: Product) => p.brand))).map((brand: string) => (
                        <div
                          key={brand}
                          onClick={() => {
                            setBrandPromotion({ ...brandPromotion, brand });
                            setShowPromotionResults(false);
                            setPromotionResults([]);
                            // Get preview for selected brand
                            fetch(`${API_BASE_ADMIN}/promotion-preview?brand=${encodeURIComponent(brand)}`)
                              .then(res => res.json())
                              .then(preview => setPromotionPreview(preview))
                              .catch(err => console.error('Error getting promotion preview:', err));
                          }}
                          style={{
                            padding: '10px',
                            cursor: 'pointer',
                            borderBottom: '1px solid #eee'
                          }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                        >
                          <div style={{ fontWeight: 'bold' }}>{brand}</div>
                          <div style={{ fontSize: '14px', color: '#666' }}>
                            {promotionResults.filter((p: Product) => p.brand === brand).length} product(s)
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              
              {/* Promotion Preview */}
              {promotionPreview && (
                <div style={{ marginBottom: '15px', padding: '12px', backgroundColor: '#fff3cd', borderRadius: '5px', border: '1px solid #ffc107' }}>
                  <div style={{ fontWeight: 'bold', color: '#856404' }}>
                    {promotionPreview.type === 'product' 
                      ? 'This promotion will affect 1 product'
                      : `This promotion will affect ${promotionPreview.count} products with brand "${brandPromotion.brand}"`
                    }
                  </div>
                </div>
              )}
              
              <div style={{ marginBottom: '15px' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Promotion Expires:</label>
                
                {/* Quick Select Options */}
                <div style={{ display: 'flex', gap: '10px', marginBottom: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + 7);
                      setBrandPromotion({ ...brandPromotion, promotionExpires: date.toISOString().split('T')[0] });
                    }}
                    style={{
                      padding: '8px 15px',
                      backgroundColor: '#e3f2fd',
                      border: '1px solid #2196F3',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    1 Week
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + 14);
                      setBrandPromotion({ ...brandPromotion, promotionExpires: date.toISOString().split('T')[0] });
                    }}
                    style={{
                      padding: '8px 15px',
                      backgroundColor: '#e3f2fd',
                      border: '1px solid #2196F3',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    2 Weeks
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const date = new Date();
                      date.setMonth(date.getMonth() + 1);
                      setBrandPromotion({ ...brandPromotion, promotionExpires: date.toISOString().split('T')[0] });
                    }}
                    style={{
                      padding: '8px 15px',
                      backgroundColor: '#e3f2fd',
                      border: '1px solid #2196F3',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    1 Month
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const date = new Date();
                      date.setMonth(date.getMonth() + 3);
                      setBrandPromotion({ ...brandPromotion, promotionExpires: date.toISOString().split('T')[0] });
                    }}
                    style={{
                      padding: '8px 15px',
                      backgroundColor: '#e3f2fd',
                      border: '1px solid #2196F3',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    3 Months
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const date = new Date();
                      date.setFullYear(date.getFullYear() + 1);
                      setBrandPromotion({ ...brandPromotion, promotionExpires: date.toISOString().split('T')[0] });
                    }}
                    style={{
                      padding: '8px 15px',
                      backgroundColor: '#e3f2fd',
                      border: '1px solid #2196F3',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '14px'
                    }}
                  >
                    1 Year
                  </button>
                </div>
                
                {/* Date Input */}
                <input
                  type="date"
                  value={brandPromotion.promotionExpires}
                  onChange={(e) => setBrandPromotion({ ...brandPromotion, promotionExpires: e.target.value })}
                  required
                  style={{ width: '100%', padding: '8px', fontSize: '16px' }}
                />
                <p style={{ fontSize: '12px', color: '#666', marginTop: '5px', margin: '5px 0 0 0' }}>
                  Promotion will expire at end of day (11:59 PM)
                </p>
              </div>
              <button 
                type="submit"
                disabled={!promotionPreview || !brandPromotion.promotionExpires}
                style={{ 
                  padding: '10px 20px', 
                  backgroundColor: (!promotionPreview || !brandPromotion.promotionExpires) ? '#ccc' : '#007AFF', 
                  color: 'white', 
                  border: 'none', 
                  cursor: (!promotionPreview || !brandPromotion.promotionExpires) ? 'not-allowed' : 'pointer',
                  fontSize: '16px'
                }}
              >
                Create Promotion
              </button>
            </form>
            
            {/* Confirmation Dialog */}
            {showPromotionConfirm && promotionPreview && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0,0,0,0.5)',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 2000
              }}>
                <div style={{
                  backgroundColor: 'white',
                  padding: '30px',
                  borderRadius: '10px',
                  maxWidth: '600px',
                  width: '90%',
                  maxHeight: '80vh',
                  overflowY: 'auto'
                }}>
                  <h3 style={{ marginBottom: '15px' }}>Confirm Promotion</h3>
                  <p style={{ marginBottom: '15px', fontSize: '16px' }}>
                    Creating this promotion will add <strong>{promotionPreview.count} product{promotionPreview.count !== 1 ? 's' : ''}</strong> to the frequently bought list.
                  </p>
                  
                  {/* Products List */}
                  <div style={{ marginBottom: '20px', maxHeight: '300px', overflowY: 'auto', border: '1px solid #e0e0e0', borderRadius: '5px', padding: '10px' }}>
                    <h4 style={{ marginBottom: '10px', fontSize: '14px', fontWeight: 'bold' }}>Products that will be promoted:</h4>
                    {promotionPreview.products && promotionPreview.products.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {promotionPreview.products.map((product: Product) => (
                          <div key={product._id} style={{ 
                            padding: '8px', 
                            backgroundColor: '#f5f5f5', 
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}>
                            <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                            <div style={{ color: '#666', fontSize: '12px' }}>
                              {product.brand} - {product.type} - ${product.price}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : promotionPreview.product ? (
                      <div style={{ 
                        padding: '8px', 
                        backgroundColor: '#f5f5f5', 
                        borderRadius: '4px',
                        fontSize: '14px'
                      }}>
                        <div style={{ fontWeight: 'bold' }}>{promotionPreview.product.name}</div>
                        <div style={{ color: '#666', fontSize: '12px' }}>
                          {promotionPreview.product.brand} - {promotionPreview.product.type} - ${promotionPreview.product.price}
                        </div>
                      </div>
                    ) : null}
                  </div>
                  
                  {brandPromotion.promotionType === 'brand' && (
                    <p style={{ marginBottom: '20px', fontSize: '14px', color: '#666' }}>
                      All recipes will be updated to use products from brand "{brandPromotion.brand}" where available.
                    </p>
                  )}
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                    <button
                      onClick={() => setShowPromotionConfirm(false)}
                      style={{
                        padding: '10px 20px',
                        backgroundColor: '#e0e0e0',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: 'pointer'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmCreatePromotion}
                      style={{
                        padding: '10px 20px',
                        backgroundColor: '#007AFF',
                        color: 'white',
                        border: 'none',
                        borderRadius: '5px',
                        cursor: 'pointer'
                      }}
                    >
                      Yes, Create Promotion
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === 'driver-ai' && (
          <div style={{ marginTop: '40px' }}>
            <h2>Create Repeated User Behavior Notification</h2>
            <p style={{ marginBottom: '20px', color: '#666' }}>
              Create a notification based on repeated user behavior patterns.
            </p>
            <button
              type="button"
              onClick={async () => {
                try {
                  const response = await fetch(`${API_BASE_CONSUMER}/send-sample-repeat-order`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' }
                  });
                  
                  if (response.ok) {
                    setMessage('Repeat order notification sent successfully!');
                  } else {
                    const error = await response.json();
                    setMessage(`Error: ${error.error}`);
                  }
                } catch (error) {
                  setMessage('Failed to send repeat order notification');
                  console.error('Error sending repeat order notification:', error);
                }
              }}
              style={{
                padding: '12px 24px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer',
                fontSize: '16px',
                fontWeight: 'bold'
              }}
            >
              Send Repeat Order Notification
            </button>
          </div>
        )}

        {activeSection === 'retailer' && (
          <div>
            <h2>Create Discount</h2>
            
            {/* Existing Discounts */}
            {discounts.length > 0 && (
              <div style={{ marginBottom: 30, padding: 15, backgroundColor: '#f5f5f5', borderRadius: 5 }}>
                <h3 style={{ marginBottom: 10 }}>Existing Discounts</h3>
                {discounts.map((disc) => (
                  <div key={disc._id} style={{ padding: 10, marginBottom: 8, backgroundColor: 'white', borderRadius: 5 }}>
                    <div style={{ fontWeight: 'bold' }}>
                      {disc.name} - {disc.brand}
                    </div>
                    <div style={{ fontSize: '12px', color: '#666' }}>
                      ${disc.originalPrice} → ${disc.price}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            <form onSubmit={handleCreateDiscount}>
              <div ref={searchRef} style={{ marginBottom: '15px', position: 'relative' }}>
                <label style={{ display: 'block', marginBottom: '5px' }}>Search Product:</label>
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => handleProductSearch(e.target.value)}
                  placeholder="Type to search products..."
                  style={{ width: '100%', padding: '8px', fontSize: '16px' }}
                />
                {showResults && productResults.length > 0 && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    backgroundColor: 'white',
                    border: '1px solid #ccc',
                    borderRadius: '5px',
                    maxHeight: '200px',
                    overflowY: 'auto',
                    zIndex: 1000,
                    marginTop: '5px'
                  }}>
                    {productResults.map((product) => (
                      <div
                        key={product._id}
                        onClick={() => handleSelectProduct(product)}
                        style={{
                          padding: '10px',
                          cursor: 'pointer',
                          borderBottom: '1px solid #eee'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f0f0'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'white'}
                      >
                        <div style={{ fontWeight: 'bold' }}>{product.name}</div>
                        <div style={{ fontSize: '14px', color: '#666' }}>
                          {product.brand} - {product.type} - ${product.price}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              
              {selectedProduct && (
                <>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Type:</label>
                    <input
                      type="text"
                      value={discount.type}
                      readOnly
                      style={{ width: '100%', padding: '8px', fontSize: '16px', backgroundColor: '#f0f0f0' }}
                    />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Name:</label>
                    <input
                      type="text"
                      value={discount.name}
                      readOnly
                      style={{ width: '100%', padding: '8px', fontSize: '16px', backgroundColor: '#f0f0f0' }}
                    />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Brand:</label>
                    <input
                      type="text"
                      value={discount.brand}
                      readOnly
                      style={{ width: '100%', padding: '8px', fontSize: '16px', backgroundColor: '#f0f0f0' }}
                    />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Original Price:</label>
                    <input
                      type="number"
                      step="0.01"
                      value={discount.originalPrice}
                      readOnly
                      style={{ width: '100%', padding: '8px', fontSize: '16px', backgroundColor: '#f0f0f0' }}
                    />
                  </div>
                  <div style={{ marginBottom: '15px' }}>
                    <label style={{ display: 'block', marginBottom: '5px' }}>New Discounted Price:</label>
                    <input
                      type="number"
                      step="0.01"
                      value={discount.price}
                      onChange={(e) => setDiscount({ ...discount, price: e.target.value })}
                      required
                      style={{ width: '100%', padding: '8px', fontSize: '16px' }}
                      placeholder="Enter discounted price"
                    />
                  </div>
                </>
              )}
              
              <button 
                type="submit"
                disabled={!selectedProduct}
                style={{ 
                  padding: '10px 20px', 
                  backgroundColor: selectedProduct ? '#007AFF' : '#ccc',
                  color: 'white', 
                  border: 'none', 
                  cursor: selectedProduct ? 'pointer' : 'not-allowed',
                  fontSize: '16px'
                }}
              >
                Create Discount
              </button>
            </form>
            <p style={{ marginTop: '20px', color: '#666' }}>
              Users with this product in their cart will receive a notification.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
