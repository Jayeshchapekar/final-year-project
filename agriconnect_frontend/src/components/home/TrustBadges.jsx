import React from 'react';
import { ShieldCheck, Truck, Headphones, CheckCircle2 } from 'lucide-react';
import { useLanguageStore } from '../../context/useLanguageStore';

export default function TrustBadges() {
  const { t } = useLanguageStore();

  const badges = [
    {
      icon: ShieldCheck,
      title: t('badgeEscrowSafety'),
      description: 'Payments locked safely until equipment work or product delivery is fulfilled.',
    },
    {
      icon: Truck,
      title: 'Hyper-Local Delivery & Rental',
      description: 'On-demand equipment dispatch and direct farm gate crop pickup.',
    },
    {
      icon: CheckCircle2,
      title: t('badgeVerifiedOwners'),
      description: 'Strict KYC document inspection and machinery condition checks.',
    },
    {
      icon: Headphones,
      title: t('badgeFastSupport'),
      description: 'Toll-free helpline (1800-3000-2434) for instant booking and order help.',
    },
  ];
  return (
    <section className="py-10 bg-slate-50 border-t border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {badges.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <div
                key={idx}
                className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-100">
                  <Icon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{badge.title}</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">{badge.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
