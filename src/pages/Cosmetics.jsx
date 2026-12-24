import React from 'react'
import Storefront from './Storefront'
import { COSMETIC_CATEGORIES } from '../constants/categories'

const Cosmetics = () => {
  return (
    <Storefront
      department="cosmetics"
      basePath="/cosmetics"
      title="Cosmetics"
      subtitle="Discover a curated sanctuary of clinical efficacy and botanical indulgence."
      preferredOrder={COSMETIC_CATEGORIES}
    />
  )
}

export default Cosmetics
