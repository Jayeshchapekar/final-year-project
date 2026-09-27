import React from 'react';
import { Link } from 'react-router-dom';
import {
  Tractor, ShieldCheck, Truck, Headphones, CheckCircle2,
  Star, MapPin, ArrowRight,
  TrendingUp, Users, Award,
  Zap, BarChart2, CloudSun, ShoppingBag,
  Sparkles, Globe2, Wheat, Quote, PhoneCall,
  User, LayoutDashboard, Calendar, LogOut
} from 'lucide-react';
import HeroCarousel from '../components/home/HeroCarousel';
import CategoryBar from '../components/home/CategoryBar';
import TrustBadges from '../components/home/TrustBadges';
import { useLanguageStore } from '../context/useLanguageStore';
import { useAuthStore } from '../context/useAuthStore';

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ value, label, icon: Icon, color, bg, border }) {
  return (
    <div className="double-bezel hover:-translate-y-1 transition-all duration-300">
      <div className="double-bezel-inner p-5 flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl ${bg} ${color} flex items-center justify-center shrink-0 border ${border} shadow-sm`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <div className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-heading ${color}`}>{value}</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">{label}</div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon: Icon, title, description, link, gradient, badge, badgeColor, exploreText }) {
  return (
    <Link
      to={link}
      className="group double-bezel hover:-translate-y-1.5 transition-all duration-300 flex flex-col"
    >
      <div className="double-bezel-inner flex-1 flex flex-col overflow-hidden">
        <div className={`h-1.5 w-full bg-gradient-to-r ${gradient}`} />
        <div className="p-6 flex-1 flex flex-col gap-4">
          <div className="flex items-start justify-between">
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
              <Icon className="w-6 h-6" />
            </div>
            <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full ${badgeColor}`}>
              {badge}
            </span>
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 font-heading group-hover:text-emerald-700 transition-colors">{title}</h3>
            <p className="text-xs text-slate-500 mt-2 leading-relaxed">{description}</p>
          </div>
          <div className="mt-auto pt-3 flex items-center justify-between text-xs font-bold text-emerald-600 border-t border-slate-100">
            <span>{exploreText || "Explore"}</span>
            <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs group-hover:translate-x-1 transition-transform">
              →
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function StepCard({ step, title, description, icon: Icon, color }) {
  return (
    <div className="flex flex-col items-center text-center relative group">
      <div className="relative mb-5">
        <div className={`w-16 h-16 rounded-2xl ${color} text-white flex items-center justify-center shadow-xl relative z-10 group-hover:scale-105 transition-transform`}>
          <Icon className="w-8 h-8" />
        </div>
        <span className="absolute -top-2 -right-2 w-7 h-7 bg-white rounded-full text-slate-950 text-[11px] font-black flex items-center justify-center shadow-md border border-slate-100 z-20">
          {step}
        </span>
      </div>
      <h3 className="text-sm font-bold text-slate-100 font-heading">{title}</h3>
      <p className="text-xs text-slate-400 mt-2 max-w-[190px] leading-relaxed">{description}</p>
    </div>
  );
}

function TestimonialCard({ name, location, avatar, avatarColor, rating, text, tag }) {
  return (
    <div className="double-bezel hover:-translate-y-1 transition-all duration-300">
      <div className="double-bezel-inner p-6 flex flex-col gap-4 relative">
        <Quote className="absolute top-4 right-4 w-7 h-7 text-slate-100" />
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full ${avatarColor} text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm`}>
            {avatar}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 font-heading">{name}</div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500">
              <MapPin className="w-3 h-3 text-emerald-600" /> {location}
            </div>
          </div>
          <span className="ml-auto text-[10px] px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full font-semibold whitespace-nowrap">{tag}</span>
        </div>
        <div className="flex gap-1">
          {Array.from({ length: rating }).map((_, i) => (
            <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          ))}
        </div>
        <p className="text-xs text-slate-600 leading-relaxed italic">"{text}"</p>
      </div>
    </div>
  );
}

function EquipmentHighlightCard({ name, category, rate, rating, reviews, available, badge, bookNowText, availableText, bookedText }) {
  return (
    <div className="double-bezel hover:-translate-y-1.5 transition-all duration-300 group flex flex-col">
      <div className="double-bezel-inner flex-1 flex flex-col overflow-hidden">
        <div className="h-36 bg-gradient-to-br from-slate-100 via-emerald-50/50 to-teal-50 flex items-center justify-center relative overflow-hidden">
          <Tractor className="w-16 h-16 text-emerald-400/80 group-hover:scale-110 transition-transform duration-300" />
          <div className="absolute top-2.5 left-2.5 flex gap-1.5">
            {available ? (
              <span className="text-[9px] font-bold px-2.5 py-0.5 bg-emerald-600 text-white rounded-full shadow-xs">{availableText || "Available"}</span>
            ) : (
              <span className="text-[9px] font-bold px-2.5 py-0.5 bg-slate-500 text-white rounded-full">{bookedText || "Booked"}</span>
            )}
            <span className="text-[9px] font-bold px-2.5 py-0.5 bg-amber-500 text-white rounded-full shadow-xs">{badge}</span>
          </div>
        </div>
        <div className="p-4 flex-1 flex flex-col">
          <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">{category}</div>
          <h4 className="text-sm font-bold text-slate-900 mt-0.5 group-hover:text-emerald-700 transition-colors font-heading">{name}</h4>
          <div className="flex items-center gap-1 mt-1.5">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            <span className="text-xs font-bold text-slate-800">{rating}</span>
            <span className="text-[10px] text-slate-400">({reviews} reviews)</span>
          </div>
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
            <div>
              <span className="text-base font-black text-slate-900 font-heading">{rate}</span>
            </div>
            <Link
              to="/equipment"
              className="text-[11px] font-bold px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-sm hover:shadow transition-all active:scale-95"
            >
              {bookNowText || "Book Now"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const { t, language } = useLanguageStore();
  const { user, isAuthenticated, logout } = useAuthStore();

  const stats = [
    { value: '12,000+', label: t('statFarmers'), icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
    { value: '3,400+', label: t('statEquipment'), icon: Tractor, color: 'text-teal-600', bg: 'bg-teal-50', border: 'border-teal-100' },
    { value: '₹4.2Cr+', label: t('statSavings'), icon: TrendingUp, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-100' },
    { value: '18 States', label: t('statStates'), icon: Globe2, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-100' },
  ];

  const features = [
    {
      icon: Tractor,
      title: t('featEquipmentTitle'),
      description: t('featEquipmentDesc'),
      link: '/equipment',
      gradient: 'from-emerald-500 to-teal-500',
      badge: 'Popular',
      badgeColor: 'bg-emerald-100 text-emerald-700',
    },
    {
      icon: ShoppingBag,
      title: t('featMarketplaceTitle'),
      description: t('featMarketplaceDesc'),
      link: '/marketplace',
      gradient: 'from-amber-500 to-orange-500',
      badge: 'Certified',
      badgeColor: 'bg-amber-100 text-amber-700',
    },
    {
      icon: BarChart2,
      title: t('featMandiTitle'),
      description: t('featMandiDesc'),
      link: '/mandi',
      gradient: 'from-blue-500 to-indigo-500',
      badge: 'Live APMC',
      badgeColor: 'bg-blue-100 text-blue-700',
    },
    {
      icon: CloudSun,
      title: t('featWeatherTitle'),
      description: t('featWeatherDesc'),
      link: '/weather',
      gradient: 'from-sky-500 to-cyan-500',
      badge: 'AI Smart',
      badgeColor: 'bg-sky-100 text-sky-700',
    },
  ];

  const steps = [
    {
      step: '01',
      title: t('step1Title'),
      description: t('step1Desc'),
      icon: Users,
      color: 'bg-emerald-600',
    },
    {
      step: '02',
      title: t('step2Title'),
      description: t('step2Desc'),
      icon: Tractor,
      color: 'bg-teal-600',
    },
    {
      step: '03',
      title: t('step3Title'),
      description: t('step3Desc'),
      icon: CheckCircle2,
      color: 'bg-amber-500',
    },
    {
      step: '04',
      title: t('step4Title'),
      description: t('step4Desc'),
      icon: TrendingUp,
      color: 'bg-blue-600',
    },
  ];

  const equipmentHighlights = [
    { name: 'Mahindra 575 DI', category: 'Tractor (50 HP)', rate: '₹750/hr', rating: 4.9, reviews: 48, available: true, badge: 'Top Rated' },
    { name: 'John Deere 5310', category: 'Tractor (55 HP)', rate: '₹900/hr', rating: 4.8, reviews: 36, available: true, badge: 'Premium' },
    { name: 'New Holland TC5.30', category: 'Harvester', rate: '₹2,200/hr', rating: 4.7, reviews: 21, available: false, badge: 'In Demand' },
    { name: 'Boom Sprayer 3000L', category: 'Sprayer Drone', rate: '₹450/hr', rating: 4.8, reviews: 61, available: true, badge: 'Best Value' },
  ];

  const testimonials = [
    {
      name: 'Rajesh Patel',
      location: 'Anand, Gujarat',
      avatar: 'R',
      avatarColor: 'bg-emerald-600',
      rating: 5,
      text: language === 'Hindi'
        ? 'एग्रीकनेक्ट ने इस सीजन में मेरे ₹80,000 बचाए! मैंने ₹18 लाख की नई मशीन खरीदने के बजाय सिर्फ ₹950/घंटा में कंबाइन हार्वेस्टर किराए पर लिया।'
        : language === 'Marathi'
        ? 'अ‍ॅग्रीकनेक्टमुळे या हंगामात माझे ₹८०,००० वाचले! १८ लाख रुपयांचे यंत्र खरेदी करण्याऐवजी फक्त ₹९५०/तास दराने हार्वेस्टर भाड्याने मिळाले.'
        : 'AgriConnect saved me ₹80,000 this season! I rented a combine harvester for just ₹950/hour instead of buying one for ₹18 lakh.',
      tag: '🌾 Wheat Farmer',
    },
    {
      name: 'Sunita Devi',
      location: 'Nashik, Maharashtra',
      avatar: 'S',
      avatarColor: 'bg-teal-600',
      rating: 5,
      text: language === 'Hindi'
        ? 'मैंने अपना खाली ट्रैक्टर लिस्ट किया और अब ऑफ-सीजन में हर महीने ₹25,000 अतिरिक्त कमाती हूँ। भुगतान हमेशा समय पर मिलता है।'
        : language === 'Marathi'
        ? 'माझा रिकामा ट्रॅक्टर लिस्ट केला आणि आता दरमहा ₹२५,००० अतिरिक्त उत्पन्न मिळते. पेमेंट्स नेहमी सुरक्षित आणि वेळेवर मिळतात.'
        : 'I listed my idle tractor and now earn ₹25,000 extra per month during off-season. The payment is always on time through escrow.',
      tag: '🚜 Equipment Owner',
    },
    {
      name: 'Mohan Kumar',
      location: 'Ludhiana, Punjab',
      avatar: 'M',
      avatarColor: 'bg-amber-600',
      rating: 5,
      text: language === 'Hindi'
        ? 'लाइव मंडी भाव फीचर बहुत उपयोगी है। एग्रीकनेक्ट के अलर्ट से मैंने अपना गेहूं ₹1,950 के बजाय ₹2,200/क्विंटल में बेचा।'
        : language === 'Marathi'
        ? 'थेट बाजारभाव सुविधेमुळे मला गव्हासाठी प्रति क्विंटल ₹२,२०० भाव मिळाला. यामुळे मोठा नफा झाला!'
        : 'The live mandi prices feature is a game changer. I waited 3 days based on price alerts and sold at ₹2,200/quintal instead of ₹1,950.',
      tag: '📈 Grain Trader',
    },
  ];

  return (
    <div className="bg-slate-50 min-h-screen">

      {/* 0. Logged-In User Quick Bar */}
      {isAuthenticated && (
        <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 text-white border-b border-emerald-700/40 px-4 py-3 shadow-md">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 text-white font-extrabold flex items-center justify-center text-sm shadow-sm backdrop-blur-xs">
                {user?.first_name ? user.first_name[0].toUpperCase() : 'U'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">
                    Namaste, {user?.first_name || 'Farmer'}! 🌾
                  </h2>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/30 text-emerald-200 border border-emerald-400/30">
                    Logged In
                  </span>
                </div>
                <p className="text-xs text-emerald-200/80">
                  {user?.email || user?.phone ? `Account: ${user.email || user.phone}` : 'Welcome to your AgriConnect portal'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to="/profile"
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow-md transition-all hover:scale-105"
              >
                <User className="w-4 h-4" />
                <span>My Profile &amp; KYC</span>
              </Link>
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/15 transition-all"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>My Dashboard</span>
              </Link>
              <Link
                to="/my-bookings"
                className="flex items-center gap-1.5 px-3.5 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/15 transition-all"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Bookings</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 px-3 py-2 bg-red-500/20 hover:bg-red-500 text-red-200 hover:text-white font-semibold text-xs rounded-xl border border-red-500/30 transition-all ml-1 cursor-pointer"
                title="Log Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Hero Carousel */}
      <HeroCarousel />

      {/* 2. Stats Bar */}
      <section className="py-10 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {stats.map((stat, i) => (
              <StatCard key={i} {...stat} />
            ))}
          </div>
        </div>
      </section>

      {/* 3. Category Bar */}
      <CategoryBar />

      {/* 4. Core Features */}
      <section className="py-20 bg-slate-50/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-emerald-500/10 text-emerald-700 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-emerald-500/20">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" /> {t('featSectionTag')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 font-heading tracking-tight">{t('featSectionTitle')}</h2>
            <p className="text-sm text-slate-500 mt-2.5 max-w-xl mx-auto leading-relaxed">
              {t('featSectionSubtitle')}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f, i) => (
              <FeatureCard key={i} {...f} exploreText={t('viewDetails')} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. Featured Equipment Highlights */}
      <section className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-teal-500/10 text-teal-700 text-xs font-bold uppercase tracking-wider rounded-full mb-2.5 border border-teal-500/20">
                <Tractor className="w-3.5 h-3.5 text-teal-600" /> {t('navEquipment')}
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-heading tracking-tight">{t('heroSlide1Title')}</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">{t('badgeVerifiedDesc')}</p>
            </div>
            <Link
              to="/equipment"
              className="group inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-emerald-700 hover:text-emerald-800 border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 rounded-full transition-all self-start sm:self-auto"
            >
              <span>{t('viewDetails')}</span>
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {equipmentHighlights.map((eq, i) => (
              <EquipmentHighlightCard
                key={i}
                {...eq}
                bookNowText={t('bookNow')}
                availableText={t('inStock')}
                bookedText={t('outOfStock')}
              />
            ))}
          </div>
          <div className="mt-8 sm:hidden">
            <Link
              to="/equipment"
              className="w-full flex items-center justify-center gap-2 py-3.5 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-full transition-colors shadow-lg shadow-emerald-600/20"
            >
              {t('heroSlide1Cta1')} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. How It Works */}
      <section className="py-20 bg-slate-950 text-white relative overflow-hidden">
        {/* Background Radial Orbs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-14">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-white/10 text-emerald-400 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-white/10 backdrop-blur-md">
              <Zap className="w-3.5 h-3.5" /> {t('howItWorksTag')}
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-heading tracking-tight">{t('howItWorksTitle')}</h2>
            <p className="text-sm text-slate-400 mt-2 max-w-lg mx-auto">
              {t('howItWorksSubtitle')}
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, i) => (
              <StepCard key={i} {...step} />
            ))}
          </div>
          <div className="mt-14 text-center">
            <Link
              to="/equipment"
              id="home-primary-rent-btn"
              className="group inline-flex items-center gap-3 pl-7 pr-2 py-2 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-sm rounded-full shadow-2xl shadow-emerald-500/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Rent Equipment</span>
              <span className="w-8 h-8 rounded-full bg-slate-950/10 group-hover:bg-slate-950/20 flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                ↗
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Testimonials */}
      <section className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 bg-amber-500/10 text-amber-700 text-xs font-bold uppercase tracking-wider rounded-full mb-3 border border-amber-500/20">
              <Star className="w-3.5 h-3.5 fill-amber-500" /> {t('testimonialsTag')}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-heading tracking-tight">{t('testimonialsTitle')}</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5">{t('testimonialsSubtitle')}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((tItem, i) => (
              <TestimonialCard key={i} {...tItem} />
            ))}
          </div>
        </div>
      </section>

      {/* 8. Trust Badges */}
      <TrustBadges />

      {/* 9. CTA Banner */}
      <section className="py-20 bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none select-none">
          <div className="absolute top-4 left-10 text-8xl">🌾</div>
          <div className="absolute bottom-4 right-10 text-8xl">🚜</div>
          <div className="absolute top-8 right-1/3 text-6xl">🌿</div>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/15 text-white text-xs font-bold uppercase tracking-wider rounded-full mb-5 border border-white/20 backdrop-blur-md">
            <Wheat className="w-3.5 h-3.5 text-emerald-300" /> AgriConnect Platform
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-white leading-tight font-heading tracking-tight">
            {t('ctaTitle')}
          </h2>
          <p className="text-emerald-100/90 text-sm sm:text-base mt-3.5 max-w-2xl mx-auto leading-relaxed">
            {t('ctaSubtitle')}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-9">
            <Link
              to="/equipment"
              id="home-cta-rent-btn"
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-3 pl-7 pr-2 py-2.5 bg-white text-emerald-900 font-extrabold text-sm rounded-full shadow-2xl hover:bg-emerald-50 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>Rent Equipment</span>
              <span className="w-8 h-8 rounded-full bg-emerald-900/10 flex items-center justify-center transition-transform group-hover:translate-x-0.5">
                ↗
              </span>
            </Link>
            <Link
              to="/owner/register"
              id="home-cta-equipment-btn"
              className="w-full sm:w-auto px-7 py-3.5 bg-emerald-900/40 border border-white/30 text-white font-bold text-sm rounded-full backdrop-blur-md hover:bg-emerald-900/60 transition-all active:scale-[0.98]"
            >
              {t('ctaRegisterOwner')} →
            </Link>
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-emerald-100 text-xs">
            <PhoneCall className="w-3.5 h-3.5 text-emerald-300" />
            <span>{t('helpline')} ({t('tollFree')}): <strong className="text-white">1800-3000-2434</strong> · 24/7 Dedicated Line</span>
          </div>
        </div>
      </section>

    </div>
  );
}
