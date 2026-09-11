import React, { useState, useEffect } from 'react';
import { Tractor, ChevronLeft, ChevronRight, PhoneCall, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguageStore } from '../../context/useLanguageStore';

function HeroCarouselComponent() {
  const t = useLanguageStore((s) => s.t);
  const [currentSlide, setCurrentSlide] = useState(0);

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
      bgGradient: 'from-emerald-900 via-teal-900 to-slate-900',
      accentColor: 'emerald',
    },
    {
      id: 2,
      badge: t('heroSlide2Badge'),
      title: t('heroSlide2Title'),
      description: t('heroSlide2Desc'),
      ctaText: 'Rent Equipment',
      ctaLink: '/equipment',
      secondaryCta: 'Check Mandi Rates',
      secondaryLink: '/mandi',
      bgGradient: 'from-amber-950 via-emerald-950 to-slate-900',
      accentColor: 'amber',
    },
    {
      id: 3,
      badge: t('heroSlide3Badge'),
      title: t('heroSlide3Title'),
      description: t('heroSlide3Desc'),
      ctaText: 'Rent Equipment',
      ctaLink: '/equipment',
      secondaryCta: 'Browse Marketplace',
      secondaryLink: '/marketplace',
      bgGradient: 'from-blue-950 via-teal-950 to-slate-900',
      accentColor: 'blue',
    },
  ], [t]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);


  const slide = slides[currentSlide];

  return (
    <div className="relative overflow-hidden bg-slate-900 text-white shadow-xl">
      <div className={`bg-gradient-to-r ${slide.bgGradient} transition-all duration-700 py-12 md:py-16`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Text Content */}
            <div className="lg:col-span-8 space-y-4">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-bold uppercase tracking-wider rounded-full border border-white/10">
                <Sparkles className="w-3.5 h-3.5" />
                {slide.badge}
              </span>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
                {slide.title}
              </h1>

              <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
                {slide.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={slide.ctaLink}
                  className="px-6 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/20 transition-all hover:scale-105"
                >
                  {slide.ctaText}
                </Link>

                <Link
                  to={slide.secondaryLink}
                  className="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm rounded-xl border border-white/20 backdrop-blur-md transition-all"
                >
                  {slide.secondaryCta}
                </Link>
              </div>

              {/* Trust Callout */}
              <div className="flex items-center gap-6 pt-4 text-xs text-slate-400 border-t border-white/10 mt-6">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{t('escrowProtected')}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <PhoneCall className="w-4 h-4 text-amber-400" />
                  <span>{t('missedCallSupport')}: <strong>1800-3000-2434</strong></span>
                </div>
              </div>
            </div>

            {/* Graphic Illustration Card */}
            <div className="lg:col-span-4 hidden lg:flex justify-center">
              <div className="glass-card-dark p-6 rounded-3xl border border-white/10 text-center shadow-2xl relative w-full max-w-sm">
                <div className="w-20 h-20 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-2xl mx-auto flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/30 mb-4">
                  <Tractor className="w-10 h-10" />
                </div>
                <h3 className="text-lg font-bold text-white">{t('assuranceTitle')}</h3>
                <p className="text-slate-400 text-xs mt-1">
                  {t('assuranceDesc')}
                </p>
                <div className="mt-4 py-2 px-3 bg-emerald-950/80 rounded-xl border border-emerald-500/30 text-emerald-400 font-bold text-xs">
                  {t('assuranceBadge')}
                </div>
              </div>
            </div>


          </div>
        </div>
      </div>

      {/* Carousel Controls */}
      <button
        onClick={() => setCurrentSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1))}
        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/30 hover:bg-black/60 text-white backdrop-blur-md transition-colors"
        aria-label="Previous Slide"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <button
        onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-black/30 hover:bg-black/60 text-white backdrop-blur-md transition-colors"
        aria-label="Next Slide"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Dot Indicators */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2" role="tablist" aria-label="Slide Selection">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentSlide(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            aria-current={currentSlide === idx ? 'true' : 'false'}
            className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer ${
              currentSlide === idx ? 'w-8 bg-emerald-400' : 'bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

const HeroCarousel = React.memo(HeroCarouselComponent);
export default HeroCarousel;
