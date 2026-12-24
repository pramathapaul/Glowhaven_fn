import React from 'react'
import Storefront from './Storefront'
import { GARMENT_CATEGORIES } from '../constants/categories'

const Atelier = () => {
  return (
    <Storefront
      department="atelier"
      basePath="/atelier"
      eyebrow="Luxury Garments"
      title="Atelier"
      subtitle="Couture, occasion wear & heirloom textiles, curated for the modern muse."
      preferredOrder={GARMENT_CATEGORIES}
      showSearch
    />
  )
}

export default Atelier
