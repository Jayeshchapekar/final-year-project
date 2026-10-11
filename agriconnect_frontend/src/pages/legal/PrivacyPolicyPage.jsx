import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, ChevronRight, AlertCircle, Mail, MapPin, Scale, Lock, FileText, UserCheck } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';

export default function PrivacyPolicyPage() {
  return (
    <div className="bg-ivory-50 min-h-screen">
      {/* Page Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white py-12 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-4xl mx-auto">
          <nav className="flex items-center gap-2 text-xs text-charcoal-400 mb-4" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-forest-400 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-charcoal-600" />
            <span className="text-white font-semibold">Privacy Policy</span>
          </nav>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-forest-800/30 border border-forest-600/30 flex items-center justify-center text-forest-400">
              <Shield className="w-5 h-5" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Privacy Policy</h1>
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
            {siteConfig.legalDisclaimer} All company, address, and officer identifiers below use clear configuration placeholders for review.
          </div>
        </div>

        {/* Content Container */}
        <div className="bg-white rounded-card border border-sand shadow-sm p-6 sm:p-10 space-y-8 text-charcoal-700 text-sm leading-relaxed">
          
          {/* Section 1 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-forest-700" />
              1. Introduction & Overview
            </h2>
            <p>
              This Privacy Policy describes how <strong className="font-semibold text-charcoal-900">{siteConfig.companyLegalName}</strong> ("AgriConnect", "we", "us", or "our"), having its registered office at <strong className="font-semibold text-charcoal-900">{siteConfig.registeredAddress}</strong>, collects, processes, and protects personal data when you use our farm equipment rental marketplace, agricultural input store, crop advisory, and associated mobile or web services (collectively, the "Platform").
            </p>
            <p>
              By accessing or using AgriConnect, you acknowledge that you have read this policy. If you do not agree with our data practices, please discontinue use of the Platform.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-forest-700" />
              2. Information We Collect
            </h2>
            <p>To provide agricultural equipment sharing and digital marketplace services, we may collect the following categories of information:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-charcoal-600">
              <li><strong>Account Credentials:</strong> Name, 10-digit mobile number, email address, password hash, and user role (Farmer, Equipment Owner, Agri Seller).</li>
              <li><strong>Verification & KYC Data:</strong> Government ID details or business registration details where required for high-value equipment rental escrow or seller verification.</li>
              <li><strong>Farm & Equipment Information:</strong> Machinery specifications, serial numbers, photographs, daily rental rates, land location, and crop schedule logs.</li>
              <li><strong>Transaction & Payment Records:</strong> Booking IDs, order line items, payment status, and payment gateway references (note: we do not store full credit card or UPI PIN numbers).</li>
              <li><strong>Location & Advisory Queries:</strong> Approximate location (district/taluka) used to provide local mandi crop market rates, weather alerts, and localized agronomy advisory.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-forest-700" />
              3. How We Use and Protect Your Information
            </h2>
            <p>We process collected data solely for legitimate operational purposes:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-charcoal-600">
              <li>Facilitating equipment rentals, owner-farmer matchmaking, and delivery dispatch.</li>
              <li>Verifying user accounts via SMS OTP authentication.</li>
              <li>Delivering automated weather advisories, harvest reminders, and mandi price alerts.</li>
              <li>Detecting fraudulent activity, payment discrepancies, and abusive bot submissions.</li>
              <li>Maintaining platform performance, resolving dispute claims, and generating tax invoices.</li>
            </ul>
          </section>

          {/* Section 4 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Shield className="w-4 h-4 text-forest-700" />
              4. Data Sharing & Third-Party Processors
            </h2>
            <p>
              We do not sell, rent, or trade your personal data to marketing brokers. We share information only with trusted service providers necessary to operate the platform under confidentiality obligations:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-charcoal-600">
              <li><strong>Transactional SMS Providers:</strong> To deliver OTP authentication and booking status updates.</li>
              <li><strong>Payment Gateways:</strong> To securely process UPI, debit/credit cards, and escrow payouts.</li>
              <li><strong>Cloud Infrastructure:</strong> Encrypted database and asset storage servers.</li>
              <li><strong>Legal Authorities:</strong> Only when strictly mandated under applicable statutory court orders or laws of <strong className="font-semibold text-charcoal-900">{siteConfig.governingLaw}</strong>.</li>
            </ul>
          </section>

          {/* Section 5 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Scale className="w-4 h-4 text-forest-700" />
              5. Your Rights & Data Retention
            </h2>
            <p>
              You maintain the right to review, update, or request deletion of your account information at any time from your Profile settings or by contacting our Grievance Officer. We retain operational data for the duration required by financial recordkeeping and tax statutes.
            </p>
          </section>

          {/* Section 6 */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-charcoal-900 flex items-center gap-2">
              <Mail className="w-4 h-4 text-forest-700" />
              6. Grievance Redressal & Contact Information
            </h2>
            <p>
              If you have inquiries, complaints, or feedback regarding data handling on AgriConnect, please reach out to our designated officer:
            </p>
            <div className="p-4 rounded-xl bg-ivory-50 border border-sand text-xs space-y-1.5">
              <p><strong>Grievance / Data Officer:</strong> {siteConfig.grievanceOfficer}</p>
              <p><strong>Organization:</strong> {siteConfig.companyLegalName}</p>
              <p><strong>Address:</strong> {siteConfig.registeredAddress}</p>
              <p><strong>Support Email:</strong> <a href={`mailto:${siteConfig.supportEmail}`} className="text-forest-700 hover:underline">{siteConfig.supportEmail}</a></p>
              <p><strong>Privacy Email:</strong> <a href={`mailto:${siteConfig.privacyEmail}`} className="text-forest-700 hover:underline">{siteConfig.privacyEmail}</a></p>
              <p><strong>Toll-Free Helpline:</strong> {siteConfig.helplineNumber} (Mon-Sat, 9:00 AM - 6:00 PM IST)</p>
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
