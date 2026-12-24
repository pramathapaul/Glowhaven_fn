import React, { createContext, useContext, useReducer, useEffect } from 'react'

const CartContext = createContext()

export const getColorIdentity = (color) => {
  if (!color) return ''
  return color.colorId || color.id || color.hex || ''
}

export const getCartItemKey = (item) => {
  if (!item) return ''
  return item.color ? `${item.id}-${getColorIdentity(item.color)}` : `${item.id}`
}

const cartReducer = (state, action) => {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { id, color, ...rest } = action.payload
      const itemKey = getCartItemKey({ id, color })

      const existing = state.items.find(item => getCartItemKey(item) === itemKey)

      if (existing) {
        return {
          ...state,
          items: state.items.map(item => (
            getCartItemKey(item) === itemKey
              ? { ...item, quantity: item.quantity + 1 }
              : item
          ))
        }
      }

      return {
        ...state,
        items: [...state.items, {
          ...rest,
          id,
          color: color || null,
          quantity: 1,
          uniqueKey: itemKey
        }]
      }
    }

    case 'REMOVE_ITEM': {
      return {
        ...state,
        items: state.items.filter(item => getCartItemKey(item) !== action.payload)
      }
    }

    case 'UPDATE_QUANTITY': {
      return {
        ...state,
        items: state.items.map(item => {
          if (getCartItemKey(item) === action.payload.uniqueKey) {
            return { ...item, quantity: Math.max(0, action.payload.quantity) }
          }
          return item
        }).filter(item => item.quantity > 0)
      }
    }
    
    case 'CLEAR_CART': {
      return { ...state, items: [] }
    }
    
    default:
      return state
  }
}

export const CartProvider = ({ children }) => {
  const [state, dispatch] = useReducer(cartReducer, { items: [] }, () => {
    const saved = localStorage.getItem('glowHavenCart')
    return saved ? JSON.parse(saved) : { items: [] }
  })

  useEffect(() => {
    localStorage.setItem('glowHavenCart', JSON.stringify(state))
  }, [state])

  const addItem = (product) => {
    dispatch({ type: 'ADD_ITEM', payload: product })
  }

  const removeItem = (uniqueKey) => {
    dispatch({ type: 'REMOVE_ITEM', payload: uniqueKey })
  }

  const updateQuantity = (uniqueKey, quantity) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { uniqueKey, quantity } })
  }

  const clearCart = () => {
    dispatch({ type: 'CLEAR_CART' })
  }

  const totalItems = state.items.reduce((sum, item) => sum + item.quantity, 0)
  const totalPrice = state.items.reduce((sum, item) => sum + (item.price * item.quantity), 0)

  return (
    <CartContext.Provider value={{
      items: state.items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      totalItems,
      totalPrice
    }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}