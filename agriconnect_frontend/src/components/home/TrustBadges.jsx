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
    <section className="py-14 bg-white border-t border-b border-sand">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {badges.map((badge, idx) => {
            const Icon = badge.icon;
            return (
              <div key={idx} className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-card bg-forest-50 text-forest-800 flex items-center justify-center shrink-0 border border-forest-100">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-charcoal-900 font-heading">{badge.title}</h3>
                  <p className="text-sm text-charcoal-500 mt-1 leading-relaxed">{badge.description}</p>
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
