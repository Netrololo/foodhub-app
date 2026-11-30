import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CartItem {
  uniqueKey: string;
  dishId: number;
  restaurantId: number;
  name: string;
  imageUrl?: string;
  modifiers: string[];
  unitPrice: number;
  quantity: number;
  participantName?: string;
}

interface CartContextType {
  items: CartItem[];
  favoriteIds: number[];
  toggleFavorite: (dishId: number) => void;
  promoCode: string;
  discountPercent: number;
  isGroupCart: boolean;
  setIsGroupCart: (val: boolean) => void;
  applyPromoCode: (code: string) => Promise<{ ok: boolean; discount: number }>;
  addToCart: (item: Omit<CartItem, 'uniqueKey' | 'quantity'>) => void;
  updateQuantity: (uniqueKey: string, delta: number) => void;
  removeFromCart: (uniqueKey: string) => void;
  clearCart: () => void;
  totalItemsCount: number;
  subtotal: number;
  deliveryCost: number;
  amountLeftForFreeDelivery: number;
  finalTotal: number;
}

const FREE_DELIVERY_THRESHOLD = 1000;
const DELIVERY_FEE = 149;

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('foodhub_cart');
    return saved ? JSON.parse(saved) : [];
  });
  const [favoriteIds, setFavoriteIds] = useState<number[]>(() => {
    const saved = localStorage.getItem('foodhub_favorites');
    return saved ? JSON.parse(saved) : [];
  });
  const [promoCode, setPromoCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [isGroupCart, setIsGroupCart] = useState(false);

  useEffect(() => {
    localStorage.setItem('foodhub_cart', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('foodhub_favorites', JSON.stringify(favoriteIds));
  }, [favoriteIds]);

  const toggleFavorite = (dishId: number) => {
    setFavoriteIds((prev) =>
      prev.includes(dishId) ? prev.filter((id) => id !== dishId) : [...prev, dishId]
    );
  };

  const applyPromoCode = async (code: string): Promise<{ ok: boolean; discount: number }> => {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { ok: false, discount: 0 };

    try {
      const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
      const res = await fetch(`${apiUrl}/promocodes/${encodeURIComponent(normalized)}`);
      if (res.ok) {
        const data = await res.json();
        setPromoCode(data.code);
        setDiscountPercent(data.discountPercent);
        return { ok: true, discount: data.discountPercent };
      }
    } catch {
      // ignore
    }
    setPromoCode('');
    setDiscountPercent(0);
    return { ok: false, discount: 0 };
  };

  const addToCart = (newItem: Omit<CartItem, 'uniqueKey' | 'quantity'>) => {
    const restId = newItem.restaurantId || 1;
    if (items.length > 0 && items[0].restaurantId && items[0].restaurantId !== restId) {
      const confirmed = window.confirm(
        'В корзине уже есть блюда из другого ресторана. Очистить корзину и добавить это блюдо?'
      );
      if (!confirmed) return;
      const uniqueKey = `${newItem.dishId}-${[...newItem.modifiers].sort().join(',')}-${newItem.participantName || ''}`;
      setItems([{ ...newItem, restaurantId: restId, uniqueKey, quantity: 1 }]);
      return;
    }

    const uniqueKey = `${newItem.dishId}-${[...newItem.modifiers].sort().join(',')}-${newItem.participantName || ''}`;
    setItems((prev) => {
      const existing = prev.find((i) => i.uniqueKey === uniqueKey);
      if (existing) {
        return prev.map((i) => (i.uniqueKey === uniqueKey ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { ...newItem, restaurantId: restId, uniqueKey, quantity: 1 }];
    });
  };

  const updateQuantity = (uniqueKey: string, delta: number) => {
    setItems((prev) =>
      prev
        .map((i) => (i.uniqueKey === uniqueKey ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (uniqueKey: string) => {
    setItems((prev) => prev.filter((i) => i.uniqueKey !== uniqueKey));
  };

  const clearCart = () => {
    setItems([]);
    setPromoCode('');
    setDiscountPercent(0);
    setIsGroupCart(false);
  };

  const totalItemsCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const discountedSubtotal = Math.round(subtotal * (1 - discountPercent / 100));
  const deliveryCost = subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const amountLeftForFreeDelivery = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const finalTotal = discountedSubtotal + deliveryCost;

  return (
    <CartContext.Provider
      value={{
        items, favoriteIds, toggleFavorite, promoCode, discountPercent,
        isGroupCart, setIsGroupCart, applyPromoCode, addToCart,
        updateQuantity, removeFromCart, clearCart, totalItemsCount,
        subtotal, deliveryCost, amountLeftForFreeDelivery, finalTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
