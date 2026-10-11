import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { equipmentApi } from '../../api/equipmentApi';
import { formatCurrency } from '../../utils/formatters';
import { useLanguageStore } from '../../context/useLanguageStore';
import { getCachedReferenceData } from '../../utils/referenceDataCache';
import { useVirtualList } from '../../hooks/useVirtualList';
import HeroCarousel from '../../components/home/HeroCarousel';
import CategoryBar from '../../components/home/CategoryBar';
import TrustBadges from '../../components/home/TrustBadges';
import { Tractor, Search, Filter, ShieldCheck, Star, CheckCircle2, ArrowRight } from 'lucide-react';

// ── Memoized Equipment Card ───────────────────────────────────────────────────
const EquipmentCardItem = React.memo(function EquipmentCardItem({ item, t }) {
  return (
    <div className="bg-white rounded-card border border-sand shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden group flex flex-col relative">
      {/* Top Badge Overlay */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1">
        <span className="px-2.5 py-1 bg-forest-800 backdrop-blur-md text-white text-[10px] font-bold rounded-lg shadow-md flex items-center gap-1">
          <ShieldCheck className="w-3 h-3" /> {t('ownerVerified') || "VERIFIED OWNER"}
        </span>
      </div>

      <div className="h-48 bg-ivory-100 relative overflow-hidden flex items-center justify-center">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.equipment_name}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-ivory-100 flex items-center justify-center text-charcoal-400">
            <Tractor className="w-16 h-16 group-hover:scale-110 transition-transform text-forest-400" />
          </div>
        )}
        <span className="absolute bottom-3 right-3 px-2 py-0.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold rounded">
          District Available
        </span>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="font-bold text-forest-800 uppercase tracking-wider">
              {item.brand_name || 'AgriConnect Certified'}
            </span>
            <div className="flex items-center gap-1 text-harvest font-bold text-xs">
              <Star className="w-3.5 h-3.5 fill-harvest text-harvest" />
              4.8 <span className="text-charcoal-400 font-normal text-[10px]">(24)</span>
            </div>
          </div>

          <h3 className="text-base font-bold text-charcoal-900 group-hover:text-forest-800 transition-colors line-clamp-1">
            {item.equipment_name}
          </h3>

          <p className="text-charcoal-500 text-xs mt-1.5 line-clamp-2">
            {item.description || 'Includes operator option, heavy-duty engine, and low fuel consumption.'}
          </p>
        </div>

        {/* Pricing and Action Buttons */}
        <div className="mt-5 pt-4 border-t border-sand-light space-y-3">
          <div className="flex items-baseline justify-between">
            <div>
              <span className="text-[10px] text-charcoal-400 uppercase font-bold block">Rental Pricing</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-black text-charcoal-900">
                  {formatCurrency(item.hourly_rate || 750)}
                </span>
                <span className="text-xs text-charcoal-500 font-medium">/ {t('perHourRate') || "Hour"}</span>
                <span className="text-[10px] text-charcoal-400 line-through">₹950</span>
              </div>
            </div>
            <span className="px-2 py-0.5 bg-forest-50 text-forest-800 text-[10px] font-bold rounded border border-forest-200">
              20% OFF
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              to={`/equipment/${item.id}`}
              className="py-2.5 px-3 bg-forest-800 hover:bg-forest-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> {t('rentNow') || "Book Now"}
            </Link>
            <Link
              to={`/equipment/${item.id}`}
              className="py-2.5 px-3 bg-ivory-100 hover:bg-ivory-200 text-charcoal-800 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center gap-1"
            >
              <ArrowRight className="w-3.5 h-3.5 text-forest-700" /> {t('viewDetails') || "Details"}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
});

export default function EquipmentCatalogPage() {
  const t = useLanguageStore((s) => s.t);
  const [equipmentList, setEquipmentList] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // 1. Fetch categories with static reference data cache (once per session)
  useEffect(() => {
    getCachedReferenceData('equipment_categories', () => equipmentApi.getCategories().catch(() => []))
      .then((catsRes) => {
        setCategories(Array.isArray(catsRes) ? catsRes : []);
      })
      .catch(() => {});
  }, []);

  // 2. Fetch equipment filtered by category
  useEffect(() => {
    let isCurrent = true;
    setLoading(true);
    equipmentApi
      .getAllEquipment({ category_id: selectedCategory || undefined })
      .then((equipRes) => {
        if (isCurrent) {
          setEquipmentList(Array.isArray(equipRes) ? equipRes : []);
        }
      })
      .catch(() => {
        if (isCurrent) setEquipmentList([]);
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [selectedCategory]);

  // 3. Memoized client-side search filtering
  const filteredList = useMemo(() => {
    if (!searchQuery.trim()) return equipmentList;
    const q = searchQuery.toLowerCase().trim();
    return equipmentList.filter(
      (item) =>
        item.equipment_name?.toLowerCase().includes(q) ||
        item.brand_name?.toLowerCase().includes(q)
    );
  }, [equipmentList, searchQuery]);

  // 4. Virtualize long equipment list for high rendering performance
  const { virtualItems, isVirtual, totalHeight } = useVirtualList({
    items: filteredList,
    itemHeight: 440,
    overscan: 4,
  });

  return (
    <div className="bg-ivory-50 min-h-screen">
      {/* BigHaat Reference Feature 1: Hero Carousel Banner */}
      <HeroCarousel />

      {/* BigHaat Reference Feature 2: Category Icon Grid Bar */}
      <CategoryBar />

      {/* Main Catalog Body */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Search & Filter Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 bg-white p-4 rounded-card border border-sand shadow-sm">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder={t('searchEquipmentPlaceholder') || "Search tractors, harvesters, Mahindra, Sonalika..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-ivory-50 border border-sand rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-forest-600"
            />
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-1.5 text-xs text-charcoal-500 font-semibold">
              <Filter className="w-4 h-4 text-forest-700" />
              {t('filterByCategory') || "Filter By:"}
            </div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full sm:w-auto py-2 px-4 bg-ivory-50 border border-sand rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-forest-600"
            >
              <option value="">{t('allEquipmentCategories') || "All Categories"}</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Section Heading */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-charcoal-900">{t('equipmentCatalogTitle') || "Featured Agri Equipment & Implements"}</h2>
            <p className="text-xs text-charcoal-500 mt-0.5">{t('equipmentCatalogSubtitle') || "Verified heavy machinery available for instant farm rental"}</p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 bg-forest-100 text-forest-800 rounded-full">
            {filteredList.length} {t('listedMachinesCount') || "Listed Machines"}
          </span>
        </div>

        {/* Product & Machinery Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-72 bg-ivory-200 rounded-card animate-pulse"></div>
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-card border border-dashed border-sand">
            <Tractor className="w-12 h-12 text-charcoal-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-charcoal-800">{t('noEquipmentFound') || "No Equipment Listed Yet"}</h3>
            <p className="text-xs text-charcoal-500 mt-1 max-w-sm mx-auto">
              Be the first equipment owner to list a tractor or harvester in your district!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {virtualItems.map(({ item }) => (
              <EquipmentCardItem key={item.id} item={item} t={t} />
            ))}
          </div>
        )}
      </div>

      {/* BigHaat Reference Feature 3: Trust Callouts Section */}
      <TrustBadges />
    </div>
  );
}
