import React, { useMemo } from 'react';
import { Tractor, Sprout, ShieldAlert, Droplets, Wrench, Leaf, Tag } from 'lucide-react';
import { useLanguageStore } from '../../context/useLanguageStore';

function CategoryBarComponent() {
  const t = useLanguageStore((s) => s.t);

  const categories = useMemo(() => [
    { id: 'tractors', name: t('catTractors'), icon: Tractor, href: '/equipment' },
    { id: 'seeds', name: t('catSeeds'), icon: Sprout, href: '/marketplace?cat=seeds' },
    { id: 'protection', name: t('catProtection'), icon: ShieldAlert, href: '/marketplace?cat=protection' },
    { id: 'nutrition', name: t('catNutrition'), icon: Droplets, href: '/marketplace?cat=nutrition' },
    { id: 'sprayers', name: t('catSprayers'), icon: Wrench, href: '/equipment?cat=sprayers' },
    { id: 'organic', name: t('catOrganic'), icon: Leaf, href: '/marketplace?cat=organic' },
    { id: 'offers', name: t('catOffers'), icon: Tag, href: '/offers' },
  ], [t]);

  return (
    <section className="py-8 bg-ivory-50 border-b border-sand">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-base sm:text-lg font-bold text-charcoal-900 font-heading tracking-tight">
            {t('browseTopCategories')}
          </h2>
          <a href="/marketplace" className="text-sm font-medium text-forest-800 hover:text-forest-700 flex items-center gap-1 group transition-colors">
            {t('viewAllCategories')}
            <span className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {categories.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                className="group flex flex-col items-center text-center p-4 rounded-card bg-white hover:bg-forest-50 border border-sand hover:border-forest-200 shadow-sm hover:shadow transition-all duration-200"
              >
                <div className="w-11 h-11 rounded-card bg-forest-50 group-hover:bg-forest-800 text-forest-800 group-hover:text-white flex items-center justify-center transition-all duration-200 mb-2.5">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-sm font-medium text-charcoal-800 group-hover:text-forest-800 font-heading leading-snug">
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
