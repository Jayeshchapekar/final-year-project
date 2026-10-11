import React, { useMemo } from 'react';
import { ShieldCheck, Truck, Headphones, CheckCircle2 } from 'lucide-react';
import { useLanguageStore } from '../../context/useLanguageStore';

function TrustBadgesComponent() {
  const t = useLanguageStore((s) => s.t);

  const badges = useMemo(() => [
    {
      icon: ShieldCheck,
      title: t('badgeEscrowSafety'),
      description: t('badgeEscrowDesc'),
    },
    {
      icon: Truck,
      title: t('badgeDeliveryTitle'),
      description: t('badgeDeliveryDesc'),
    },
    {
      icon: CheckCircle2,
      title: t('badgeVerifiedOwners'),
      description: t('badgeVerifiedDesc'),
    },
    {
      icon: Headphones,
      title: t('badgeFastSupport'),
      description: t('badgeSupportDesc'),
    },
  ], [t]);

  return (
    <section className="py-12 bg-white border-t border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 lg:divide-x divide-slate-200/90 border border-slate-200/90 rounded-2xl bg-slate-50/50">
          {badges.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <div
                key={idx}
                className="p-6 flex items-start gap-4 transition-colors hover:bg-white"
              >
                <div className="w-11 h-11 rounded-lg bg-emerald-900/10 text-emerald-800 flex items-center justify-center shrink-0 border border-emerald-800/15">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 font-heading tracking-tight">{badge.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed font-normal">{badge.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const TrustBadges = React.memo(TrustBadgesComponent);
export default TrustBadges;
