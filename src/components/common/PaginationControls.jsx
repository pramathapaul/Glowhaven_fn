import React from 'react'

const PaginationControls = ({ pagination, onPageChange }) => {
  if (!pagination) return null
  const pages = Number(pagination.pages) || 0
  const page = Number(pagination.page) || 1
  const total = Number(pagination.total) || 0
  if (pages <= 1) return null

  const hasPrevious = pagination.hasPrevious ?? page > 1
  const hasNext = pagination.hasNext ?? page < pages

  return (
    <nav aria-label="Pagination" className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6">
      <p className="text-sm text-on-surface-variant">
        Page {page} of {pages} ({total} total)
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPrevious}
          className="flex items-center gap-1 px-4 py-2 rounded-full border border-outline-variant text-sm font-medium hover:bg-surface-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="material-symbols-outlined text-base">arrow_back</span>
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNext}
          className="flex items-center gap-1 px-4 py-2 rounded-full border border-outline-variant text-sm font-medium hover:bg-surface-container transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Next
          <span className="material-symbols-outlined text-base">arrow_forward</span>
        </button>
      </div>
    </nav>
  )
}

export default PaginationControls
