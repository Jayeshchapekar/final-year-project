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
    <div className="relative overflow-hidden bg-[#0a1b12] text-white border-b border-[#18412d]/80">
      {/* Authentic Agricultural Field Photography Backdrop */}
      <div 
        className="absolute inset-0 pointer-events-none bg-cover bg-center opacity-30 mix-blend-luminosity scale-105 transition-transform duration-1000"
        style={{
          backgroundImage: "url('/images/hero_field.webp')",
        }}
      />
      {/* Dark Forest Calibrated Gradient Overlay for WCAG Contrast */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0a1b12]/95 via-[#112a1d]/85 to-[#0a1b12]/95" />

      <div className="transition-all duration-700 py-16 md:py-24 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Text Content */}
            <div className="lg:col-span-7 space-y-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-emerald-950/80 text-emerald-300 text-xs font-semibold tracking-wide rounded-full border border-emerald-700/40">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                <span>{slide.badge}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08] text-white">
                {slide.title}
              </h1>

              <p className="text-slate-300 text-base sm:text-lg max-w-2xl leading-relaxed font-normal">
                {slide.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                {/* Primary Button-in-Button CTA with solid enterprise brand styling */}
                <Link
                  to={slide.ctaLink}
                  className="group inline-flex items-center gap-3 pl-6 pr-2.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-lg border border-emerald-500/40 shadow-sm transition-all hover:translate-y-[-1px] active:translate-y-0"
                >
                  <span>{slide.ctaText}</span>
                  <span className="w-7 h-7 rounded-md bg-emerald-800/80 group-hover:bg-emerald-700 flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                    <span className="text-xs">↗</span>
                  </span>
                </Link>

                {/* Secondary Crisp Enterprise CTA */}
                <Link
                  to={slide.secondaryLink}
                  className="px-6 py-3 bg-slate-900/80 hover:bg-slate-800 text-slate-200 font-semibold text-sm rounded-lg border border-slate-700/80 transition-all active:scale-[0.98]"
                >
                  {slide.secondaryCta}
                </Link>
              </div>

              {/* Trust Callout with Dual-Tone SVG Icons */}
              <div className="flex flex-wrap items-center gap-6 pt-5 text-xs text-slate-300 border-t border-slate-800/90 mt-6">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>{t('escrowProtected')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <PhoneCall className="w-4 h-4 text-emerald-400" />
                  <span>{t('missedCallSupport')}: <strong className="text-white font-semibold">1800-3000-2434</strong></span>
                </div>
              </div>
            </div>

            {/* Graphic Illustration Enterprise Telemetry Console */}
            <div className="lg:col-span-5 hidden lg:flex justify-end">
              <div className="w-full max-w-md bg-[#0a1b12] border border-emerald-900/60 rounded-2xl p-6 shadow-xl relative overflow-hidden">
                <div className="flex items-center justify-between pb-4 border-b border-emerald-900/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-900/50 border border-emerald-700/40 text-emerald-400 flex items-center justify-center">
                      <Tractor className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white font-heading uppercase tracking-wider">{t('assuranceTitle')}</div>
                      <div className="text-[11px] text-emerald-400/90 font-medium">Pan-India Fleet Active</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 bg-emerald-950 text-emerald-300 rounded-md border border-emerald-700/40">
                    Live Telemetry
                  </span>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-emerald-950 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Available Tractors &amp; Harvesters</span>
                    <span className="text-sm font-extrabold text-white font-heading">3,400+ Units</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-emerald-950 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Payment Protection</span>
                    <span className="text-xs font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800/40">100% Escrow</span>
                  </div>
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-emerald-950 flex items-center justify-between">
                    <span className="text-xs text-slate-400">Verified Machine Operators</span>
                    <span className="text-sm font-extrabold text-white font-heading">GPS &amp; KYC Checked</span>
                  </div>
                </div>

                <p className="text-slate-400 text-xs mt-4 leading-relaxed">
                  {t('assuranceDesc')}
                </p>

                <div className="mt-5 py-2.5 px-3 bg-emerald-950/90 rounded-lg border border-emerald-700/40 text-emerald-300 font-bold text-xs tracking-wide text-center">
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
