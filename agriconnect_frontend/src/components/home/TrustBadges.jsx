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
    <section className="py-12 bg-slate-100/60 border-t border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {badges.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <div
                key={idx}
                className="double-bezel hover:-translate-y-1 transition-all duration-300"
              >
                <div className="double-bezel-inner p-5 flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-500/20 shadow-sm">
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 font-heading">{badge.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{badge.description}</p>
                  </div>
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
