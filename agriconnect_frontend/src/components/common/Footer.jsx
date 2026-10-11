import React from 'react';
import { Link } from 'react-router-dom';
import { Tractor, Heart, ShieldCheck, PhoneCall, Mail } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';

function FooterComponent() {
  return (
    <footer className="bg-forest-950 text-forest-200 text-sm border-t border-forest-900 mt-auto" role="contentinfo" aria-label="Site Footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-10 border-b border-forest-900">
          
          {/* Column 1: Brand & Helpline */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-card bg-forest-800 flex items-center justify-center text-white group-hover:bg-forest-700 transition-colors">
                <Tractor className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-bold text-white tracking-tight font-heading block leading-none">AgriConnect</span>
                <span className="block text-[10px] uppercase tracking-widest text-forest-400 font-semibold mt-0.5">Smart Farming</span>
              </div>
            </Link>
            <p className="text-forest-300 leading-relaxed text-sm">
              Democratizing on-demand farm equipment sharing, certified inputs marketplace, and localized agro-climatic advisory for Indian farmers.
            </p>
            <div className="pt-1 space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-forest-400 shrink-0" />
                <span>Helpline: <strong className="text-white">{siteConfig.helplineNumber}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-forest-400 shrink-0" />
                <span>Email: <span className="text-forest-100">{siteConfig.supportEmail}</span></span>
              </div>
            </div>
          </div>

          {/* Column 2: Farmer Services */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 font-heading">Farm Services</h3>
            <ul className="space-y-2.5 text-forest-300">
              <li>
                <Link to="/equipment" className="hover:text-white transition-colors">Rent Equipment</Link>
              </li>
              <li>
                <Link to="/marketplace" className="hover:text-white transition-colors">Agri-Marketplace</Link>
              </li>
              <li>
                <Link to="/mandi" className="hover:text-white transition-colors">Live APMC Mandi Rates</Link>
              </li>
              <li>
                <Link to="/weather" className="hover:text-white transition-colors">Agri Weather Advisory</Link>
              </li>
              <li>
                <Link to="/crop-doctor" className="hover:text-white transition-colors">AI Crop Doctor</Link>
              </li>
              <li>
                <Link to="/crop-calendar" className="hover:text-white transition-colors">Crop Calendar Schedules</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Partner Portals */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 font-heading">Partner Portals</h3>
            <ul className="space-y-2.5 text-forest-300">
              <li>
                <Link to="/owner/register" className="hover:text-white transition-colors">List Your Equipment</Link>
              </li>
              <li>
                <Link to="/seller/register" className="hover:text-white transition-colors">Sell Agri-Inputs</Link>
              </li>
              <li>
                <Link to="/my-bookings" className="hover:text-white transition-colors">Equipment Bookings</Link>
              </li>
              <li>
                <Link to="/my-orders" className="hover:text-white transition-colors">Marketplace Orders</Link>
              </li>
              <li>
                <Link to="/payments" className="hover:text-white transition-colors">Invoices & Escrow Ledger</Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & Security */}
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4 font-heading">Trust & Legal</h3>
            <ul className="space-y-2.5 text-forest-300">
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-white transition-colors">Terms & Conditions</Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('agriconnect_cookie_consent');
                    window.dispatchEvent(new Event('cookie_consent_reset'));
                  }}
                  className="hover:text-white transition-colors text-left"
                >
                  Manage Cookie Preferences
                </button>
              </li>
            </ul>
            <div className="mt-5 p-4 rounded-card bg-forest-900 border border-forest-800 text-sm space-y-1.5">
              <div className="flex items-center gap-1.5 text-forest-300 font-semibold">
                <ShieldCheck className="w-4 h-4 text-forest-400" /> Escrow Protected
              </div>
              <p className="text-xs text-forest-400 leading-relaxed">
                All rental transactions held in escrow until machinery handover confirmation.
              </p>
            </div>
          </div>

        </div>

        {/* Bottom copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-forest-400 text-sm">
          <p>
            © {new Date().getFullYear()} {siteConfig.companyLegalName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-forest-200 transition-colors">Privacy</Link>
            <span>·</span>
            <Link to="/terms-and-conditions" className="hover:text-forest-200 transition-colors">Terms</Link>
          </div>
          <div className="flex items-center gap-1 text-sm">
            Built with <Heart className="w-3.5 h-3.5 text-terracotta fill-terracotta inline mx-0.5" /> for Final Year Project CSE
          </div>
        </div>
      </div>
    </footer>
  );
}

const Footer = React.memo(FooterComponent);
export default Footer;
