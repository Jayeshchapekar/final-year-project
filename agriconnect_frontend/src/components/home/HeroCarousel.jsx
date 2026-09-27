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
    <div className="relative overflow-hidden bg-slate-950 text-white shadow-2xl border-b border-slate-800">
      {/* Background Radial Glow */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/15 rounded-full blur-[100px]" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-teal-500/10 rounded-full blur-[100px]" />
      </div>

      <div className={`bg-gradient-to-r ${slide.bgGradient} transition-all duration-700 py-14 md:py-20 relative z-10`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            
            {/* Text Content */}
            <div className="lg:col-span-8 space-y-6">
              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/10 backdrop-blur-md text-emerald-300 text-xs font-semibold tracking-wide rounded-full border border-white/15 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                {slide.badge}
              </span>

              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] font-heading">
                {slide.title}
              </h1>

              <p className="text-slate-300 text-sm sm:text-base lg:text-lg max-w-2xl leading-relaxed font-normal">
                {slide.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {/* Primary Button-in-Button CTA */}
                <Link
                  to={slide.ctaLink}
                  className="group inline-flex items-center gap-3 pl-6 pr-2 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm rounded-full shadow-lg shadow-emerald-500/25 transition-all hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>{slide.ctaText}</span>
                  <span className="w-8 h-8 rounded-full bg-slate-950/10 group-hover:bg-slate-950/20 flex items-center justify-center transition-all group-hover:translate-x-0.5">
                    <span className="text-xs">↗</span>
                  </span>
                </Link>

                {/* Secondary Ghost Glass CTA */}
                <Link
                  to={slide.secondaryLink}
                  className="px-6 py-3.5 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm rounded-full border border-white/20 backdrop-blur-md transition-all hover:border-white/30 active:scale-[0.98]"
                >
                  {slide.secondaryCta}
                </Link>
              </div>

              {/* Trust Callout */}
              <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-400 border-t border-white/10 mt-6">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{t('escrowProtected')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-amber-400" />
                  <span>{t('missedCallSupport')}: <strong className="text-slate-200">1800-3000-2434</strong></span>
                </div>
              </div>
            </div>

            {/* Graphic Illustration Double-Bezel Card */}
            <div className="lg:col-span-4 hidden lg:flex justify-center">
              <div className="double-bezel-dark w-full max-w-sm">
                <div className="double-bezel-dark-inner p-7 text-center">
                  <div className="w-20 h-20 bg-gradient-to-tr from-emerald-500 to-teal-400 rounded-2xl mx-auto flex items-center justify-center text-slate-950 shadow-xl shadow-emerald-500/30 mb-5 group-hover:scale-105 transition-transform">
                    <Tractor className="w-10 h-10" />
                  </div>
                  <h3 className="text-lg font-bold text-white font-heading">{t('assuranceTitle')}</h3>
                  <p className="text-slate-400 text-xs mt-1.5 leading-relaxed">
                    {t('assuranceDesc')}
                  </p>
                  <div className="mt-5 py-2 px-3 bg-emerald-950/90 rounded-xl border border-emerald-500/30 text-emerald-400 font-bold text-xs tracking-wide">
                    {t('assuranceBadge')}
                  </div>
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
