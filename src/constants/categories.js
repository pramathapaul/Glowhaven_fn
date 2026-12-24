export const COSMETIC_CATEGORIES = [
  'Serums', 'Moisturizers', 'Cleansers', 'Masks', 'Toners', 'Eye Care',
  'Sun Care', 'Lipsticks', 'Nail Polish', 'Makeup', 'Accessories', 'Fragrance', 'Body Wash'
]

export const GARMENT_CATEGORIES = [
  'Sarees', 'Lehengas', 'Kurtis', 'Suits', 'Dresses', 'Gowns',
  'Co-ord Sets', 'Menswear', 'Dupattas'
]

export const CATEGORIES_BY_DEPARTMENT = {
  cosmetics: COSMETIC_CATEGORIES,
  atelier: GARMENT_CATEGORIES
}

export const DEPARTMENTS = [
  { value: 'cosmetics', label: 'Cosmetics' },
  { value: 'atelier', label: 'Atelier (Luxury Garments)' }
]

export const DEPARTMENT_LABELS = {
  cosmetics: 'Cosmetics',
  atelier: 'Atelier'
}

export const DEPARTMENT_BASE_PATHS = {
  cosmetics: '/cosmetics',
  atelier: '/atelier'
}

export const getProductDepartment = (product) => (
  product?.department === 'atelier' ? 'atelier' : 'cosmetics'
)
