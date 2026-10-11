import React, { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, ShieldCheck, PhoneCall } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguageStore } from '../../context/useLanguageStore';

function HeroCarouselComponent() {
  const t = useLanguageStore((s) => s.t);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const slides = React.useMemo(() => [
    {
      id: 1,
      badge: t('heroSlide1Badge'),
      title: t('heroSlide1Title'),
      description: t('heroSlide1Desc'),
      ctaText: 'Rent Equipment',
      ctaLink: '/equipment',
      secondaryCta: 'List Your Equipment',
      secondaryLink: '/owner/register',
      image: '/images/hero_field.webp',
    },
    {
      id: 2,
      badge: t('heroSlide2Badge'),
      title: t('heroSlide2Title'),
      description: t('heroSlide2Desc'),
      ctaText: 'Browse Marketplace',
      ctaLink: '/marketplace',
      secondaryCta: 'Check Mandi Rates',
      secondaryLink: '/mandi',
      image: '/images/hero_field.webp',
    },
    {
      id: 3,
      badge: t('heroSlide3Badge'),
      title: t('heroSlide3Title'),
      description: t('heroSlide3Desc'),
      ctaText: 'Try Crop Doctor',
      ctaLink: '/crop-doctor',
      secondaryCta: 'Browse Marketplace',
      secondaryLink: '/marketplace',
      image: '/images/hero_field.webp',
    },
  ], [t]);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length, isPaused]);

  const goTo = useCallback((idx) => setCurrentSlide(idx), []);
  const goPrev = useCallback(() => setCurrentSlide((p) => (p === 0 ? slides.length - 1 : p - 1)), [slides.length]);
  const goNext = useCallback(() => setCurrentSlide((p) => (p + 1) % slides.length), [slides.length]);

  const slide = slides[currentSlide];

  return (
    <section
      className="relative overflow-hidden bg-forest-950"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      aria-roledescription="carousel"
      aria-label="Hero banner"
    >
      {/* Background photo */}
      <div
        className="absolute inset-0 bg-cover bg-center transition-opacity duration-700"
        style={{
          backgroundImage: `url('${slide.image}')`,
          opacity: 0.2,
        }}
      />
      {/* Gradient overlay for text contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-forest-950/95 via-forest-950/85 to-forest-950/90" />

      <div className="relative z-10 py-16 md:py-24 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-6">

            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-forest-900/80 text-forest-300 text-sm font-medium tracking-wide rounded-btn border border-forest-700/40">
              {slide.badge}
            </div>

            {/* Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.1] text-white font-heading">
              {slide.title}
            </h1>

            {/* Description */}
            <p className="text-forest-200 text-base sm:text-lg max-w-xl leading-relaxed">
              {slide.description}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={slide.ctaLink}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white text-forest-900 font-semibold text-sm rounded-btn shadow-sm hover:bg-ivory-100 transition-all"
              >
                {slide.ctaText}
                <span className="text-forest-600">→</span>
              </Link>
              <Link
                to={slide.secondaryLink}
                className="px-6 py-3 text-forest-100 font-medium text-sm rounded-btn border border-forest-600/50 hover:bg-forest-900/50 transition-all"
              >
                {slide.secondaryCta}
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center gap-6 pt-4 text-sm text-forest-300 border-t border-forest-800/60 mt-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-forest-400" />
                <span>{t('escrowProtected')}</span>
              </div>
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-forest-400" />
                <span>{t('missedCallSupport')}: <strong className="text-white">1800-3000-2434</strong></span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Carousel Controls */}
      <button
        onClick={goPrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-btn bg-forest-900/50 hover:bg-forest-900/80 text-white transition-colors"
        aria-label="Previous Slide"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        onClick={goNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-btn bg-forest-900/50 hover:bg-forest-900/80 text-white transition-colors"
        aria-label="Next Slide"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Dot Indicators */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2" role="tablist" aria-label="Slide Selection">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => goTo(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            aria-current={currentSlide === idx ? 'true' : 'false'}
            className={`h-2 rounded-full transition-all cursor-pointer ${
              currentSlide === idx ? 'w-8 bg-white' : 'w-2 bg-white/40 hover:bg-white/60'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

const HeroCarousel = React.memo(HeroCarouselComponent);
export default HeroCarousel;
