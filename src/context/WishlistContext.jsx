import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAdminToast } from './ToastContext';

const WishlistContext = createContext();

export const useWishlist = () => useContext(WishlistContext);

const getProductId = (item) => {
  if (!item) return null;
  const rawId = item._id ?? item.id;
  return rawId != null ? String(rawId) : null;
};

const loadInitialWishlist = () => {
  try {
    const savedWishlist = localStorage.getItem('om_wishlist');
    if (!savedWishlist) return [];
    const parsed = JSON.parse(savedWishlist);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to read wishlist from localStorage:', err);
    return [];
  }
};

export const WishlistProvider = ({ children }) => {
  const { addToast } = useAdminToast();
  const [wishlist, setWishlist] = useState(loadInitialWishlist);

  useEffect(() => {
    try {
      localStorage.setItem('om_wishlist', JSON.stringify(wishlist));
    } catch (err) {
      console.error('Failed to save wishlist to localStorage:', err);
      addToast('Failed to save wishlist changes. Please try again.', 'error');
    }
  }, [wishlist, addToast]);

  const addToWishlist = useCallback(
    (product) => {
      const productId = getProductId(product);
      if (!productId) {
        addToast('Unable to add product to wishlist.', 'error');
        return;
      }

      const productName = product.name ? `"${product.name}"` : 'Product';
      const exists = wishlist.some((item) => getProductId(item) === productId);

      if (exists) {
        addToast(`${productName} is already in your wishlist.`, 'warning');
        return;
      }

      setWishlist((prevWishlist) => {
        if (prevWishlist.some((item) => getProductId(item) === productId)) {
          return prevWishlist;
        }
        return [...prevWishlist, product];
      });
      addToast(`${productName} added to wishlist!`, 'success');
    },
    [wishlist, addToast]
  );

  const removeFromWishlist = useCallback(
    (productOrId) => {
      const productId =
        typeof productOrId === 'object' ? getProductId(productOrId) : productOrId != null ? String(productOrId) : null;
      if (!productId) {
        addToast('Unable to remove product from wishlist.', 'error');
        return;
      }

      const existing = wishlist.find((item) => getProductId(item) === productId);
      const productName = existing?.name ? `"${existing.name}"` : 'Product';

      setWishlist((prevWishlist) =>
        prevWishlist.filter((item) => getProductId(item) !== productId)
      );
      if (existing) {
        addToast(`${productName} removed from wishlist.`, 'success');
      }
    },
    [wishlist, addToast]
  );

  const toggleWishlist = useCallback(
    (product) => {
      const productId = getProductId(product);
      if (!productId) {
        addToast('Unable to update wishlist. Please try again.', 'error');
        return;
      }

      const exists = wishlist.some((item) => getProductId(item) === productId);
      if (exists) {
        removeFromWishlist(product);
      } else {
        addToWishlist(product);
      }
    },
    [wishlist, addToWishlist, removeFromWishlist, addToast]
  );

  const isWishlisted = useCallback(
    (productId) => {
      if (productId == null) return false;
      const normalizedId = String(productId);
      return wishlist.some((item) => getProductId(item) === normalizedId);
    },
    [wishlist]
  );

  return (
    <WishlistContext.Provider
      value={{ wishlist, addToWishlist, removeFromWishlist, toggleWishlist, isWishlisted }}
    >
      {children}
    </WishlistContext.Provider>
  );
};
