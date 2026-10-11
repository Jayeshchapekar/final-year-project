import React from 'react';
import { Link } from 'react-router-dom';
import {
  Tractor, ShieldCheck, Truck, Headphones, CheckCircle2,
  Star, MapPin, ArrowRight,
  TrendingUp, Users,
  BarChart2, CloudSun, ShoppingBag,
  Sprout, Leaf, PhoneCall, Quote
} from 'lucide-react';
import HeroCarousel from '../components/home/HeroCarousel';
import CategoryBar from '../components/home/CategoryBar';
import TrustBadges from '../components/home/TrustBadges';
import { useLanguageStore } from '../context/useLanguageStore';
import { useAuthStore } from '../context/useAuthStore';

// ─── Equipment Card ─────────────────────────────────────────────────────────

function EquipmentCard({ name, category, rate, rating, reviews, available, bookNowText, availableText, bookedText }) {
  return (
    <div className="bg-white border border-sand rounded-card overflow-hidden hover:border-forest-200 hover:shadow-md transition-all duration-200 flex flex-col group">
      <div className="h-40 bg-ivory-100 flex items-center justify-center relative border-b border-sand-light">
        <Tractor className="w-16 h-16 text-forest-300 group-hover:text-forest-400 transition-colors" />
        <span className={`absolute top-3 left-3 text-xs font-medium px-2.5 py-1 rounded-btn ${
          available
            ? 'bg-forest-50 text-forest-800 border border-forest-200'
            : 'bg-ivory-200 text-charcoal-600 border border-sand'
        }`}>
          {available ? (availableText || 'Available') : (bookedText || 'Booked')}
        </span>
      </div>
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <span className="text-xs font-medium text-charcoal-500 uppercase tracking-wider">{category}</span>
          <h3 className="text-base font-semibold text-charcoal-900 mt-1 group-hover:text-forest-800 transition-colors font-heading">
            {name}
          </h3>
          <div className="flex items-center gap-1 mt-2">
            <Star className="w-3.5 h-3.5 fill-harvest text-harvest" />
            <span className="text-sm font-medium text-charcoal-800">{rating}</span>
            <span className="text-sm text-charcoal-400">({reviews})</span>
          </div>
        </div>
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-sand-light">
          <span className="text-lg font-bold text-charcoal-900 font-heading">{rate}</span>
          <Link
            to="/equipment"
            className="text-sm font-medium px-4 py-2 bg-forest-800 hover:bg-forest-700 text-white rounded-btn transition-colors"
          >
            {bookNowText || 'Book Now'}
          </Link>
        </div>
      </div>
    </div>
  );
}


// ─── Main Page ────────────────────────────────────────────────────────────────

export default function HomePage() {
  const { t, language } = useLanguageStore();
  const { isAuthenticated } = useAuthStore();

  const steps = [
    {
      step: '01',
      title: t('step1Title'),
      description: t('step1Desc'),
      icon: Users,
    },
    {
      step: '02',
      title: t('step2Title'),
      description: t('step2Desc'),
      icon: Tractor,
    },
    {
      step: '03',
      title: t('step3Title'),
      description: t('step3Desc'),
      icon: ShieldCheck,
    },
    {
      step: '04',
      title: t('step4Title'),
      description: t('step4Desc'),
      icon: TrendingUp,
    },
  ];

  const equipmentHighlights = [
    { name: 'Mahindra 575 DI', category: 'Heavy Tractor (50 HP)', rate: '₹750/hr', rating: 4.9, reviews: 48, available: true },
    { name: 'John Deere 5310', category: 'High-Torque Tractor (55 HP)', rate: '₹900/hr', rating: 4.8, reviews: 36, available: true },
    { name: 'New Holland TC5.30', category: 'Multi-Crop Harvester', rate: '₹2,200/hr', rating: 4.7, reviews: 21, available: false },
    { name: 'Boom Sprayer 3000L', category: 'Precision Sprayer', rate: '₹450/hr', rating: 4.8, reviews: 61, available: true },
  ];

  return (
    <div className="bg-ivory-50 min-h-screen">

      {/* 1. Hero */}
      <HeroCarousel />

      {/* 2. Category Bar */}
      <CategoryBar />

      {/* 3. Core Features — two-column editorial layout */}
      <section className="py-16 md:py-20 bg-ivory-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-charcoal-900 tracking-tight font-heading leading-tight">
              {t('featSectionTitle')}
            </h2>
            <p className="text-base text-charcoal-600 mt-3 leading-relaxed">
              {t('featSectionSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Equipment Rental */}
            <div className="bg-forest-950 text-white rounded-panel p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-card bg-forest-800 text-forest-300 flex items-center justify-center">
                    <Tractor className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium text-forest-300">Equipment Rental</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-white font-heading leading-tight">
                  {t('featEquipmentTitle')}
                </h3>
                <p className="text-forest-200 text-sm mt-3 leading-relaxed">
                  {t('featEquipmentDesc')}
                </p>
                <div className="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-forest-800">
                  <div className="text-center">
                    <div className="text-xs text-forest-400">Pricing</div>
                    <div className="text-sm font-semibold text-white mt-0.5">Per Hour / Acre</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-forest-400">Verification</div>
                    <div className="text-sm font-semibold text-white mt-0.5">Pre-Work Check</div>
                  </div>
                  <div className="text-center">
                    <div className="text-xs text-forest-400">Payment</div>
                    <div className="text-sm font-semibold text-forest-300 mt-0.5">100% Escrow</div>
                  </div>
                </div>
              </div>
              <div className="mt-8">
                <Link
                  to="/equipment"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-forest-900 font-semibold text-sm rounded-btn hover:bg-ivory-100 transition-all"
                >
                  Explore Equipment
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Agri-Inputs Marketplace */}
            <div className="bg-white rounded-panel p-8 flex flex-col justify-between border border-sand">
              <div>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-card bg-harvest-soft text-harvest flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium text-charcoal-600">Agri-Inputs Marketplace</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold text-charcoal-900 font-heading leading-tight">
                  {t('featMarketplaceTitle')}
                </h3>
                <p className="text-charcoal-600 text-sm mt-3 leading-relaxed">
                  {t('featMarketplaceDesc')}
                </p>
                <ul className="mt-5 space-y-3 text-sm text-charcoal-700">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest-600 shrink-0 mt-0.5" />
                    <span>Lab-tested hybrid seeds with certified germination rate</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest-600 shrink-0 mt-0.5" />
                    <span>Bio-fertilizers &amp; organic pesticides from licensed distributors</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-forest-600 shrink-0 mt-0.5" />
                    <span>Doorstep farm delivery across major agricultural blocks</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-forest-800 hover:bg-forest-700 text-white font-semibold text-sm rounded-btn transition-colors"
                >
                  Browse Marketplace
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Mandi Prices */}
            <div className="bg-white rounded-panel p-7 border border-sand flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-card bg-forest-50 text-forest-800 flex items-center justify-center border border-forest-100">
                    <BarChart2 className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium text-charcoal-600">Market Intelligence</span>
                </div>
                <h3 className="text-lg font-bold text-charcoal-900 font-heading">
                  {t('featMandiTitle')}
                </h3>
                <p className="text-sm text-charcoal-600 mt-2 leading-relaxed">
                  {t('featMandiDesc')}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-sand-light flex items-center justify-between">
                <Link
                  to="/mandi"
                  className="text-sm font-medium text-forest-800 hover:text-forest-700 flex items-center gap-1.5"
                >
                  Check Live Prices <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-xs text-charcoal-400">Agmarknet synced</span>
              </div>
            </div>

            {/* Weather Advisory */}
            <div className="bg-white rounded-panel p-7 border border-sand flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-card bg-forest-50 text-forest-800 flex items-center justify-center border border-forest-100">
                    <CloudSun className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-medium text-charcoal-600">Weather Advisory</span>
                </div>
                <h3 className="text-lg font-bold text-charcoal-900 font-heading">
                  {t('featWeatherTitle')}
                </h3>
                <p className="text-sm text-charcoal-600 mt-2 leading-relaxed">
                  {t('featWeatherDesc')}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-sand-light flex items-center justify-between">
                <Link
                  to="/weather"
                  className="text-sm font-medium text-forest-800 hover:text-forest-700 flex items-center gap-1.5"
                >
                  View Forecast <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <span className="text-xs text-charcoal-400">IMD radar updated</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Equipment */}
      <section className="py-16 md:py-20 bg-white border-t border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-charcoal-900 tracking-tight font-heading">
                Featured Equipment
              </h2>
              <p className="text-sm text-charcoal-600 mt-1">{t('badgeVerifiedDesc')}</p>
            </div>
            <Link
              to="/equipment"
              className="group inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-forest-800 border border-sand bg-white hover:bg-forest-50 hover:border-forest-200 rounded-btn transition-all self-start sm:self-auto"
            >
              View All Equipment
              <span className="group-hover:translate-x-0.5 transition-transform">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {equipmentHighlights.map((eq, i) => (
              <EquipmentCard
                key={i}
                {...eq}
                bookNowText={t('bookNow')}
                availableText={t('inStock')}
                bookedText={t('outOfStock')}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. How It Works */}
      <section className="py-16 md:py-20 bg-forest-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-2xl sm:text-3xl font-bold font-heading tracking-tight text-white">
              {t('howItWorksTitle')}
            </h2>
            <p className="text-sm text-forest-300 mt-2.5 max-w-lg mx-auto">
              {t('howItWorksSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((stepItem, i) => {
              const Icon = stepItem.icon;
              return (
                <div key={i} className="bg-forest-900/50 rounded-panel p-6 border border-forest-800/60">
                  <div className="flex items-center justify-between mb-5">
                    <span className="text-2xl font-bold font-heading text-forest-400">
                      {stepItem.step}
                    </span>
                    <div className="w-10 h-10 rounded-card bg-forest-800 text-forest-300 border border-forest-700 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-white font-heading">
                    {stepItem.title}
                  </h3>
                  <p className="text-sm text-forest-300 mt-2 leading-relaxed">
                    {stepItem.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              to="/equipment"
              id="home-primary-rent-btn"
              className="inline-flex items-center gap-2 px-6 py-3 bg-white text-forest-900 font-semibold text-sm rounded-btn shadow-sm hover:bg-ivory-100 transition-all"
            >
              Get Started
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Testimonials */}
      <section className="py-16 md:py-20 bg-ivory-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-charcoal-900 font-heading tracking-tight">
              {t('testimonialsTitle')}
            </h2>
            <p className="text-sm text-charcoal-600 mt-1.5">{t('testimonialsSubtitle')}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* Testimonial 1 */}
            <div className="lg:col-span-2 bg-white border border-sand rounded-panel p-7 relative">
              <Quote className="absolute top-6 right-6 w-8 h-8 text-sand-light pointer-events-none" />
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-forest-800 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                  R
                </div>
                <div>
                  <div className="text-base font-semibold text-charcoal-900 font-heading">Rajesh Patel</div>
                  <div className="flex items-center gap-1 text-sm text-charcoal-500">
                    <MapPin className="w-3.5 h-3.5 text-forest-700" /> Anand, Gujarat
                  </div>
                </div>
                <span className="ml-auto text-xs px-2.5 py-1 badge-forest rounded-btn font-medium">
                  <Sprout className="w-3 h-3 inline mr-1" />Wheat Cultivator
                </span>
              </div>
              <div className="flex gap-0.5 mt-3">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-harvest text-harvest" />
                ))}
              </div>
              <p className="text-sm text-charcoal-700 leading-relaxed mt-4 italic">
                "{language === 'Hindi'
                  ? 'एग्रीकनेक्ट ने इस सीजन में मेरे ₹80,000 बचाए! मैंने ₹18 लाख की नई मशीन खरीदने के बजाय सिर्फ ₹950/घंटा में कंबाइन हार्वेस्टर किराए पर लिया।'
                  : language === 'Marathi'
                  ? 'अ‍ॅग्रीकनेक्टमुळे या हंगामात माझे ₹८०,००० वाचले! १८ लाख रुपयांचे यंत्र खरेदी करण्याऐवजी फक्त ₹९५०/तास दराने हार्वेस्टर भाड्याने मिळाले.'
                  : 'AgriConnect saved me ₹80,000 this season! I rented a combine harvester for just ₹950/hour instead of buying one for ₹18 lakh.'}"
              </p>
              <div className="mt-5 pt-4 border-t border-sand-light flex items-center justify-between text-sm text-charcoal-500">
                <span>Verified Escrow Booking</span>
                <span className="font-medium text-forest-800">Saved 42% on Harvesting</span>
              </div>
            </div>

            {/* Testimonials 2 & 3 stacked */}
            <div className="flex flex-col gap-6">
              <div className="bg-white border border-sand rounded-panel p-6 flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-forest-700 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                    S
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-charcoal-900 font-heading">Sunita Devi</div>
                    <div className="flex items-center gap-1 text-xs text-charcoal-500">
                      <MapPin className="w-3 h-3 text-forest-700" /> Nashik, Maharashtra
                    </div>
                  </div>
                </div>
                <div className="flex gap-0.5 mt-2.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-harvest text-harvest" />
                  ))}
                </div>
                <p className="text-sm text-charcoal-600 leading-relaxed mt-2.5 italic">
                  "{language === 'Hindi'
                    ? 'मैंने अपना खाली ट्रैक्टर लिस्ट किया और अब ऑफ-सीजन में हर महीने ₹25,000 अतिरिक्त कमाती हूँ।'
                    : language === 'Marathi'
                    ? 'माझा रिकामा ट्रॅक्टर लिस्ट केला आणि आता दरमहा ₹२५,००० अतिरिक्त उत्पन्न मिळते.'
                    : 'I listed my idle tractor and now earn ₹25,000 extra per month during off-season. Payouts are on time.'}"
                </p>
              </div>

              <div className="bg-white border border-sand rounded-panel p-6 flex-1">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-harvest text-white font-semibold text-sm flex items-center justify-center shrink-0">
                    M
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-charcoal-900 font-heading">Mohan Kumar</div>
                    <div className="flex items-center gap-1 text-xs text-charcoal-500">
                      <MapPin className="w-3 h-3 text-forest-700" /> Ludhiana, Punjab
                    </div>
                  </div>
                </div>
                <div className="flex gap-0.5 mt-2.5">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-harvest text-harvest" />
                  ))}
                </div>
                <p className="text-sm text-charcoal-600 leading-relaxed mt-2.5 italic">
                  "{language === 'Hindi'
                    ? 'लाइव मंडी भाव फीचर बहुत उपयोगी है। एग्रीकनेक्ट के अलर्ट से मैंने अपना गेहूं ₹2,200/क्विंटल में बेचा।'
                    : language === 'Marathi'
                    ? 'थेट बाजारभाव सुविधेमुळे मला गव्हासाठी प्रति क्विंटल ₹२,२०० भाव मिळाला.'
                    : 'The live mandi prices feature is a game changer. I waited 3 days and sold at ₹2,200/quintal.'}"
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Trust Badges */}
      <TrustBadges />

      {/* 8. Final CTA */}
      <section className="py-16 md:py-20 bg-forest-950">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight font-heading tracking-tight">
            {t('ctaTitle')}
          </h2>

          <p className="text-forest-300 text-base mt-4 max-w-xl mx-auto leading-relaxed">
            {t('ctaSubtitle')}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-8">
            <Link
              to="/equipment"
              id="home-cta-rent-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 bg-white text-forest-900 font-semibold text-sm rounded-btn hover:bg-ivory-100 transition-all"
            >
              Rent Equipment Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/owner/register"
              id="home-cta-equipment-btn"
              className="w-full sm:w-auto px-7 py-3 text-forest-100 font-medium text-sm rounded-btn border border-forest-600/50 hover:bg-forest-900/50 transition-all text-center"
            >
              {t('ctaRegisterOwner')} →
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 text-forest-300 text-sm">
            <PhoneCall className="w-4 h-4 text-forest-400" />
            <span>{t('helpline')} ({t('tollFree')}): <strong className="text-white">1800-3000-2434</strong></span>
          </div>
        </div>
      </section>

    </div>
  );
}
