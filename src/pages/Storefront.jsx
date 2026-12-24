import React, { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductList from '../components/products/ProductList'
import { api } from '../api/database'

const orderCategories = (list, preferredOrder) => [
  ...preferredOrder.filter((c) => list.includes(c)),
  ...list.filter((c) => !preferredOrder.includes(c)).sort()
]

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' }
]

const Storefront = ({
  department = 'cosmetics',
  basePath = '/cosmetics',
  eyebrow = '',
  title,
  subtitle = '',
  preferredOrder = [],
  showSearch = false
}) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category') || 'All'
  const search = searchParams.get('search') || ''
  const sort = searchParams.get('sort') || 'newest'

  const [categories, setCategories] = useState(null)
  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  useEffect(() => {
    let cancelled = false

    const loadCategories = async () => {
      try {
        const data = await api.getCategories({ department })
        if (cancelled) return
        const list = Array.isArray(data?.categories)
          ? data.categories
          : Array.isArray(data) ? data : []
        setCategories(orderCategories(list, preferredOrder))
      } catch (error) {
        console.error('Error loading categories:', error)
        if (!cancelled) setCategories(preferredOrder)
      }
    }

    loadCategories()
    return () => { cancelled = true }
  }, [department, preferredOrder])

  const updateParams = (updates) => {
    const next = new URLSearchParams(searchParams)
    if (!Object.prototype.hasOwnProperty.call(updates, 'page')) {
      next.delete('page')
    }
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || value === 'All' || value === 'newest') {
        next.delete(key)
      } else {
        next.set(key, value)
      }
    })
    setSearchParams(next)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateParams({ search: searchInput.trim(), category: 'All' })
  }

  return (
    <div className="max-w-container-max mx-auto px-margin-mobile md:px-margin-desktop pt-32 pb-stack-xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter mb-8">
        <div>
          {search ? (
            <>
              <h1 className="font-playfair text-display-lg-mobile md:text-headline-md text-on-surface">
                Search Results
              </h1>
              <p className="text-body-lg text-on-surface-variant">
                Showing results for "<span className="font-semibold text-primary">{search}</span>"
              </p>
            </>
          ) : (
            <>
              {eyebrow && (
                <span className="font-label-caps text-label-caps text-[#7b5455] tracking-[0.3em] flex items-center gap-2 mb-2">
                  <span className="w-6 h-0.5 bg-[#7b5455]"></span>
                  {eyebrow}
                </span>
              )}
              <h1 className="font-playfair text-display-lg-mobile md:text-headline-md text-on-surface">
                {category === 'All' ? title : category}
              </h1>
              {subtitle && (
                <p className="text-body-lg text-on-surface-variant">
                  {subtitle}
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          {showSearch && (
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <span className="material-symbols-outlined absolute left-4 text-outline text-[20px] pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={`Search ${title?.toLowerCase() || 'products'}...`}
                aria-label={`Search ${title || 'products'}`}
                maxLength={80}
                className="w-full sm:w-56 bg-surface-container-low border-none rounded-full py-3 pl-11 pr-4 text-body-md focus:ring-1 focus:ring-primary-container outline-none"
              />
            </form>
          )}
          <div className="relative">
            <select
              value={sort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              aria-label="Sort products"
              className="w-full appearance-none bg-surface-container-low border-none rounded-full py-3 px-6 pr-10 text-body-md focus:ring-1 focus:ring-primary-container cursor-pointer"
            >
              {SORT_OPTIONS.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-outline">expand_more</span>
          </div>
        </div>
      </div>

      {/* Category Chips - Only show when not searching */}
      {!search && categories && (
        <>
          <div className="md:hidden relative mb-6">
            <select
              value={category}
              onChange={(e) => updateParams({ category: e.target.value })}
              aria-label="Filter by category"
              className="w-full appearance-none bg-surface-container-low border-none rounded-full py-3 px-6 pr-10 text-body-md focus:ring-1 focus:ring-primary-container cursor-pointer"
            >
              {['All', ...categories].map(cat => (
                <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
              ))}
            </select>
            <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-outline">expand_more</span>
          </div>

          <div className="hidden md:flex flex-wrap gap-3 mb-6">
            {['All', ...categories].map(cat => {
              const isActive = category === cat
              return (
                <Link
                  key={cat}
                  to={`${basePath}${cat === 'All' ? '' : `?category=${encodeURIComponent(cat)}`}`}
                  className={`whitespace-nowrap px-6 py-2 rounded-full font-label-caps text-label-caps transition-all ${
                    isActive ? 'bg-primary text-on-primary' : 'bg-secondary-container text-on-secondary-container hover:bg-primary-container'
                  }`}
                >
                  {cat}
                </Link>
              )
            })}
          </div>
        </>
      )}

      {/* Product Grid */}
      <ProductList department={department} basePath={basePath} />
    </div>
  )
}

export default Storefront
