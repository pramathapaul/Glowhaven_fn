import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const FEATURED_SLIDES = [
  {
    src: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?w=800&q=80',
    alt: 'Serum Secrets collection'
  },
  {
    src: 'https://images.pexels.com/photos/30229015/pexels-photo-30229015.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Face oil serum dropper in amber bottle'
  },
  {
    src: 'https://images.pexels.com/photos/8709562/pexels-photo-8709562.jpeg?auto=compress&cs=tinysrgb&w=800',
    alt: 'Ritual face serum with dropper and cotton flowers'
  }
]

const SLIDE_INTERVAL_MS = 4000

const FeaturedCollections = () => {
  const [slideIndex, setSlideIndex] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIndex((current) => (current + 1) % FEATURED_SLIDES.length)
    }, SLIDE_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="px-5 md:px-20 py-16 max-w-[1280px] mx-auto">
      <div className="flex justify-between items-end mb-6">
        <div>
          <span className="font-label-caps text-label-caps text-[#7b5455] tracking-[0.3em] uppercase">The Essentials</span>
          <h3 className="font-playfair text-[32px] mt-1">Featured Lines</h3>
        </div>
        <div className="flex items-end gap-5">
          <Link to="/cosmetics" className="font-label-caps text-label-caps text-[#7b5455] border-b border-[#7b5455] pb-1">
            View All →
          </Link>
          <Link to="/atelier" className="font-label-caps text-label-caps text-[#7b5455] border-b border-[#7b5455] pb-1">
            Atelier →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Large Featured Card with switchable background */}
        <div className="md:col-span-8 group relative aspect-[4/5] md:aspect-auto md:h-[600px] bg-[#e4e2de] overflow-hidden rounded-2xl">
          {FEATURED_SLIDES.map((slide, index) => (
            <img
              key={slide.src}
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${index === slideIndex ? 'opacity-100' : 'opacity-0'}`}
              src={slide.src}
              alt={slide.alt}
              loading={index === 0 ? 'eager' : 'lazy'}
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/800x1000/e4e2de/7b5455?text=Serum+Secrets'
              }}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
          <div className="absolute top-4 right-4 flex gap-2 z-10">
            {FEATURED_SLIDES.map((slide, index) => (
              <button
                key={slide.src}
                type="button"
                aria-label={`Show background ${index + 1}`}
                onClick={() => setSlideIndex(index)}
                className={`w-2.5 h-2.5 rounded-full transition-colors ${index === slideIndex ? 'bg-white' : 'bg-white/40 hover:bg-white/70'}`}
              />
            ))}
          </div>
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <h4 className="font-playfair text-2xl mb-2">Serum Secrets</h4>
            <p className="text-base opacity-90">Clinical results, ritual experience.</p>
            <Link to="/cosmetics?category=Serums" className="inline-block mt-4 border border-white/50 text-white px-6 py-2 rounded-full font-label-caps text-label-caps hover:bg-white hover:text-black transition-all">
              Explore
            </Link>
          </div>
        </div>

        {/* Small Grid */}
        <div className="md:col-span-4 flex flex-col gap-6">
          <div className="group relative h-[288px] bg-[#eae7e7] rounded-2xl overflow-hidden">
            <img 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              src="https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&q=80"
              alt="Moisturizers"
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/400x400/eae7e7/7b5455?text=Moisturizers'
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-end p-6">
              <div>
                <h5 className="text-white font-playfair text-2xl">Moisturizers</h5>
                <Link to="/cosmetics?category=Moisturizers" className="text-white/80 text-sm hover:text-white transition-colors">Shop Now →</Link>
              </div>
            </div>
          </div>
          <div className="group relative h-[288px] bg-[#eae7e7] rounded-2xl overflow-hidden">
            <img 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
              src="https://d2z7ottcqwxv1o.cloudfront.net/media/assets/prompts/saree-photography-prompts-prompt-5.webp"
              alt="Luxury Saree"
              onError={(e) => {
                e.target.src = 'https://via.placeholder.com/400x400/eae7e7/7b5455?text=Luxury+Saree'
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent flex items-end p-6">
              <div>
                <h5 className="text-white font-playfair text-2xl">Luxury Saree</h5>
                <Link to="/atelier?category=Sarees" className="text-white/80 text-sm hover:text-white transition-colors">Shop Now →</Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default FeaturedCollections
