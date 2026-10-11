import React, { useMemo } from 'react';
import { Tractor, Sprout, ShieldAlert, Droplets, Wrench, Leaf, Sparkles, Tag } from 'lucide-react';
import { useLanguageStore } from '../../context/useLanguageStore';

function CategoryBarComponent() {
  const t = useLanguageStore((s) => s.t);

  const categories = useMemo(() => [
    { id: 'tractors', name: t('catTractors'), icon: Tractor, color: 'bg-emerald-500', href: '/equipment' },
    { id: 'seeds', name: t('catSeeds'), icon: Sprout, color: 'bg-amber-500', href: '/marketplace?cat=seeds' },
    { id: 'protection', name: t('catProtection'), icon: ShieldAlert, color: 'bg-blue-500', href: '/marketplace?cat=protection' },
    { id: 'nutrition', name: t('catNutrition'), icon: Droplets, color: 'bg-teal-500', href: '/marketplace?cat=nutrition' },
    { id: 'sprayers', name: t('catSprayers'), icon: Wrench, color: 'bg-indigo-500', href: '/equipment?cat=sprayers' },
    { id: 'organic', name: t('catOrganic'), icon: Leaf, color: 'bg-green-600', href: '/marketplace?cat=organic' },
    { id: 'offers', name: t('catOffers'), icon: Tag, color: 'bg-red-500', href: '/offers' },
  ], [t]);

  return (
    <section className="py-8 bg-[#fdfbf7] border-b border-[#e5dfd5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[#18412d] animate-pulse" />
            <h2 className="text-base sm:text-lg font-bold text-[#191d1a] font-heading tracking-tight">
              {t('browseTopCategories')}
            </h2>
          </div>
          <a href="/marketplace" className="text-xs font-bold text-[#18412d] hover:text-[#2d6a4f] flex items-center gap-1 group transition-colors">
            {t('viewAllCategories')}
            <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
          {categories.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                className="group flex flex-col items-center text-center p-3.5 rounded-xl bg-white hover:bg-[#f7f3eb] border border-[#e5dfd5] hover:border-[#18412d]/40 shadow-[0_1px_3px_rgba(25,29,26,0.04)] hover:shadow-xs transition-all duration-200"
              >
                <div className="w-12 h-12 rounded-xl bg-[#e3efe7] group-hover:bg-[#18412d] text-[#18412d] group-hover:text-white flex items-center justify-center transition-all duration-200 mb-2.5 shadow-2xs">
                  <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                </div>
                <span className="text-xs font-bold text-[#272f2a] group-hover:text-[#18412d] font-heading leading-snug">
                  {item.name}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const CategoryBar = React.memo(CategoryBarComponent);
export default CategoryBar;
