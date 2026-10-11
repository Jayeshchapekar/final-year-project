import React from 'react';
import { Link } from 'react-router-dom';
import { Scale, ChevronRight, AlertCircle, Shield, Tractor, ShoppingBag, CreditCard, HelpCircle } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';

export default function TermsPage() {
  return (
    <div className="bg-ivory-50 min-h-screen">
      {/* Page Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-4xl mx-auto">
          <nav className="flex items-center gap-2 text-xs text-charcoal-400 mb-4" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-forest-400 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-charcoal-600" />
            <span className="text-white font-semibold">Terms & Conditions</span>
          </nav>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-forest-800/30 border border-forest-600/30 flex items-center justify-center text-forest-400">
              <Scale className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Terms & Conditions</h1>
          </div>
          <p className="text-charcoal-400 text-xs sm:text-sm mt-1">
            Last Updated: September 2026 · Version 1.0 (Pre-production Template)
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Required Pre-production Legal Disclaimer Notice */}
        <div className="mb-8 p-4 rounded-card bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3 shadow-xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed">
            <strong className="font-bold block text-amber-950 mb-0.5">Important Informational Notice:</strong>
            {siteConfig.legalDisclaimer} These terms outline general marketplace policies and require formal customization and ratification for your business entity.
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white rounded-card border border-sand shadow-sm p-6 sm:p-10 space-y-8 text-charcoal-700 text-sm leading-relaxed">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-forest-700" />
              1. Platform Agreement & Acceptance
            </h2>
            <p>
              These Terms of Service constitute a binding agreement between you and <strong className="font-semibold text-charcoal-900">{siteConfig.companyLegalName}</strong> ("AgriConnect"). By registering, listing machinery, renting farm equipment, purchasing agricultural inputs, or utilizing advisory tools on the Platform, you consent to be bound by these terms.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Tractor className="w-4 h-4 text-forest-700" />
              2. Equipment Sharing & Rental Guidelines
            </h2>
            <ul className="list-disc pl-5 space-y-2 text-xs sm:text-sm text-charcoal-600">
              <li><strong>Owner Obligations:</strong> Equipment Owners represent that listed tractors, harvesters, and implements are in good mechanical working order, properly maintained, and compliant with safety guidelines.</li>
              <li><strong>Renter Obligations:</strong> Renters agree to operate machinery solely for authorized agricultural purposes, provide trained operators if required, and return machinery in the same condition as received.</li>
              <li><strong>Damage & Security Deposits:</strong> In the event of machinery damage resulting from negligence or unauthorized use, security deposits held in escrow may be applied toward certified repairs following our dispute mediation process.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-forest-700" />
              3. Agri-Marketplace Terms
            </h2>
            <p>
              Sellers listing agricultural inputs (certified seeds, biological fertilizers, crop protection products) must hold valid dealer licenses and authentic product warranties. Buyers are encouraged to inspect packaging seals upon delivery. Claims for damaged or incorrect goods must be submitted within 48 hours of order delivery.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-forest-700" />
              4. Payments, Escrow & Cancellations
            </h2>
            <p>
              AgriConnect provides payment facilitation and escrow-protected milestone payments to ensure mutual security between farmers and owners. Full refunds are issued for cancellations initiated before equipment dispatch, subject to our posted cancellation timeframes.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-forest-700" />
              5. Intermediary Status & Limitation of Liability
            </h2>
            <p>
              AgriConnect operates as an electronic marketplace platform connecting independent agricultural service providers, equipment owners, and farming enterprises. To the maximum extent permitted by applicable law, AgriConnect shall not be liable for indirect, incidental, or consequential damages resulting from equipment operation or weather advisories.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-forest-700" />
              6. Dispute Arbitration & Governing Law
            </h2>
            <p>
              These Terms and any dispute arising from your use of the Platform shall be governed by and construed in accordance with the laws of <strong className="font-semibold text-charcoal-900">{siteConfig.governingLaw}</strong>, without regard to conflict of law principles. Parties agree to submit to the exclusive jurisdiction of the competent courts located in <strong className="font-semibold text-charcoal-900">{siteConfig.governingLaw}</strong>.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-forest-700" />
              7. Contact & Support
            </h2>
            <p>
              For questions concerning these Terms, contact our administration desk:
            </p>
            <div className="p-4 rounded-xl bg-ivory-50 border border-sand text-xs space-y-1">
              <p><strong>Entity:</strong> {siteConfig.companyLegalName}</p>
              <p><strong>Address:</strong> {siteConfig.registeredAddress}</p>
              <p><strong>Support Email:</strong> <a href={`mailto:${siteConfig.supportEmail}`} className="text-forest-700 hover:underline">{siteConfig.supportEmail}</a></p>
              <p><strong>Toll-Free Helpline:</strong> {siteConfig.helplineNumber}</p>
            </div>
          </section>

        </div>

        {/* Back Link */}
        <div className="mt-8 text-center">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-forest-800 hover:text-forest-800">
            ← Return to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
}
