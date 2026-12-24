import React, { useState, useEffect, useCallback } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { api } from '../../api/database'
import ProductCard from './ProductCard'
import PaginationControls from '../common/PaginationControls'

const ProductList = ({ department = 'cosmetics', basePath = '/cosmetics' }) => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [totalProducts, setTotalProducts] = useState(0)
  const [pagination, setPagination] = useState(null)

  const category = searchParams.get('category') || 'All'
  const search = searchParams.get('search') || ''
  const sort = searchParams.get('sort') || 'newest'
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const params = {}
      if (department) params.department = department
      if (category !== 'All') params.category = category
      if (search) params.search = search
      if (sort) params.sort = sort
      if (page > 1) params.page = page

      const response = await api.getProducts(params)
      const productArray = Array.isArray(response) ? response : []
      const meta = response?.pagination || null

      setProducts(productArray)
      setPagination(meta)
      setTotalProducts(meta?.total ?? productArray.length)
    } catch (error) {
      console.error('Error loading products:', error)
      setError('Failed to load products. Please try again.')
      setProducts([])
      setPagination(null)
      setTotalProducts(0)
    } finally {
      setLoading(false)
    }
  }, [category, search, sort, department, page])

  const goToPage = (nextPage) => {
    const next = new URLSearchParams(searchParams)
    if (nextPage <= 1) next.delete('page')
    else next.set('page', String(nextPage))
    setSearchParams(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  // Loading skeleton
  if (loading) {
    const skeletonItems = Array.from({ length: 12 }, (_, i) => i)
    return (
      <>
        <div className="flex items-center gap-4 mb-4">
          <div className="h-6 bg-secondary-container rounded w-32 animate-pulse"></div>
          <div className="h-6 bg-secondary-container rounded w-24 animate-pulse"></div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-gutter">
          {skeletonItems.map((index) => (
            <div key={`skeleton-${index}`} className="animate-pulse">
              <div className="aspect-[4/3] bg-secondary-container rounded-2xl"></div>
              <div className="h-4 bg-secondary-container rounded mt-4 w-3/4"></div>
              <div className="h-4 bg-secondary-container rounded mt-2 w-1/2"></div>
            </div>
          ))}
        </div>
      </>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="text-center py-12">
        <span className="material-symbols-outlined text-6xl text-error mb-4 block">error</span>
        <p className="text-on-surface-variant text-body-lg">{error}</p>
        <button 
          onClick={loadProducts}
          className="mt-4 bg-primary text-on-primary px-6 py-2 rounded-full font-label-caps text-label-caps hover:bg-on-background transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  // No products found
  if (!products || products.length === 0) {
    return (
      <div className="text-center py-12">
        <span className="material-symbols-outlined text-6xl text-outline mb-4 block">search</span>
        <h3 className="font-playfair text-headline-sm mb-2">No products found</h3>
        {search ? (
          <>
            <p className="text-on-surface-variant text-body-md">
              We couldn't find any products matching "<strong>{search}</strong>"
            </p>
            <p className="text-on-surface-variant text-sm mt-2">
              Try adjusting your search or browse our categories
            </p>
            <Link
              to={basePath}
              className="inline-block mt-4 border border-primary text-primary px-6 py-2 rounded-full font-label-caps text-label-caps hover:bg-primary-container/10 transition-colors"
            >
              Clear Search
            </Link>
          </>
        ) : (
          <>
            <p className="text-on-surface-variant text-body-md">
              No products available in this category
            </p>
            <Link to={basePath} className="inline-block mt-4 bg-primary text-on-primary px-6 py-2 rounded-full font-label-caps text-label-caps hover:bg-on-background transition-colors">
              View All Products
            </Link>
          </>
        )}
      </div>
    )
  }

  return (
    <>
      {/* Results count */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-on-surface-variant text-sm">
          {totalProducts} product{totalProducts !== 1 ? 's' : ''} found
          {search && ` for "${search}"`}
        </p>
        {search && (
          <Link to={basePath} className="text-primary text-sm font-label-caps hover:underline">
            Clear Search
          </Link>
        )}
      </div>
      
      {/* Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-gutter">
        {products.map((product) => (
          <ProductCard key={product._id || product.id} product={product} compact />
        ))}
      </div>
      <PaginationControls pagination={pagination} onPageChange={goToPage} />
    </>
  )
}

export default ProductList