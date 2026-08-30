import React from 'react';
import { Tractor, Sprout, ShieldAlert, Droplets, Wrench, Leaf, Sparkles, Tag } from 'lucide-react';

const categories = [
  { id: 'tractors', name: 'Tractors & Implements', icon: Tractor, color: 'bg-emerald-500', href: '/equipment' },
  { id: 'seeds', name: 'High-Yield Seeds', icon: Sprout, color: 'bg-amber-500', href: '/marketplace?cat=seeds' },
  { id: 'protection', name: 'Crop Protection', icon: ShieldAlert, color: 'bg-blue-500', href: '/marketplace?cat=protection' },
  { id: 'nutrition', name: 'Crop Nutrition & Bio', icon: Droplets, color: 'bg-teal-500', href: '/marketplace?cat=nutrition' },
  { id: 'sprayers', name: 'Sprayers & Drones', icon: Wrench, color: 'bg-indigo-500', href: '/equipment?cat=sprayers' },
  { id: 'organic', name: 'Organic Farming', icon: Leaf, color: 'bg-green-600', href: '/marketplace?cat=organic' },
  { id: 'offers', name: 'Special Discounts', icon: Tag, color: 'bg-red-500', href: '/offers' },
];

export default function CategoryBar() {
  return (
    <section className="py-6 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-600" />
            Browse Top Categories
          </h2>
          <a to="/categories" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 hover:underline">
            View All Categories →
          </a>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 gap-4">
          {categories.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.id}
                href={item.href}
                className="group flex flex-col items-center text-center p-2 rounded-2xl hover:bg-slate-50 transition-all duration-300"
              >
                <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${item.color} text-white flex items-center justify-center shadow-md shadow-slate-200 group-hover:scale-110 group-hover:shadow-lg transition-all`}>
                  <Icon className="w-7 h-7" />
                </div>
                <span className="text-xs font-semibold text-slate-700 group-hover:text-emerald-700 mt-2 line-clamp-2 leading-tight">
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
