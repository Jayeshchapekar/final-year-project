import React from 'react';
import { Link } from 'react-router-dom';
import { Tractor, Heart, ShieldCheck, PhoneCall, Mail } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';

function FooterComponent() {
  return (
    <footer className="bg-slate-950 text-slate-300 text-xs border-t border-slate-800 mt-auto" role="contentinfo" aria-label="Site Footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-slate-800/80">
          
          {/* Column 1: Brand & Helpline */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 rounded-xl bg-[#072418] border border-emerald-700/50 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-800 group-hover:text-white transition-all">
                <Tractor className="w-5 h-5" />
              </div>
              <div>
                <span className="text-lg font-bold text-white tracking-tight font-serif-brand block leading-none">AgriConnect</span>
                <span className="block text-[9px] uppercase tracking-widest text-emerald-400 font-bold mt-0.5">Smart Farming</span>
              </div>
            </Link>
            <p className="text-slate-400 leading-relaxed text-xs">
              Democratizing on-demand farm equipment sharing, certified inputs marketplace, and localized agro-climatic advisory for Indian farmers.
            </p>
            <div className="pt-1 text-slate-300 space-y-1 text-xs">
              <div className="flex items-center gap-2">
                <PhoneCall className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Helpline: <strong className="text-white">{siteConfig.helplineNumber}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Email: <span className="text-slate-200">{siteConfig.supportEmail}</span></span>
              </div>
            </div>
          </div>

          {/* Column 2: Farmer Services */}
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3">Farm Services</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link to="/equipment" className="hover:text-emerald-400 transition-colors">Rent Equipment</Link>
              </li>
              <li>
                <Link to="/marketplace" className="hover:text-emerald-400 transition-colors">Agri-Marketplace</Link>
              </li>
              <li>
                <Link to="/mandi" className="hover:text-emerald-400 transition-colors">Live APMC Mandi Rates</Link>
              </li>
              <li>
                <Link to="/weather" className="hover:text-emerald-400 transition-colors">Agri Weather Advisory</Link>
              </li>
              <li>
                <Link to="/crop-doctor" className="hover:text-emerald-400 transition-colors">AI Crop Doctor</Link>
              </li>
              <li>
                <Link to="/crop-calendar" className="hover:text-emerald-400 transition-colors">Crop Calendar Schedules</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Partner Portals */}
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3">Partner Portals</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link to="/owner/register" className="hover:text-emerald-400 transition-colors">List Your Equipment</Link>
              </li>
              <li>
                <Link to="/seller/register" className="hover:text-emerald-400 transition-colors">Sell Agri-Inputs</Link>
              </li>
              <li>
                <Link to="/my-bookings" className="hover:text-emerald-400 transition-colors">Equipment Bookings</Link>
              </li>
              <li>
                <Link to="/my-orders" className="hover:text-emerald-400 transition-colors">Marketplace Orders</Link>
              </li>
              <li>
                <Link to="/payments" className="hover:text-emerald-400 transition-colors">Invoices & Escrow Ledger</Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Legal & Security */}
          <div>
            <h3 className="text-xs font-extrabold text-white uppercase tracking-wider mb-3">Trust & Legal</h3>
            <ul className="space-y-2 text-slate-400">
              <li>
                <Link to="/privacy-policy" className="hover:text-emerald-400 transition-colors">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-emerald-400 transition-colors">Terms & Conditions</Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('agriconnect_cookie_consent');
                    window.dispatchEvent(new Event('cookie_consent_reset'));
                  }}
                  className="hover:text-emerald-400 transition-colors text-left"
                >
                  Manage Cookie Preferences
                </button>
              </li>
            </ul>
            <div className="mt-4 p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-400 space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" /> Escrow Protected
              </div>
              <p className="text-[10px] text-slate-500 leading-tight">
                All rental transactions held in escrow until machinery handover confirmation.
              </p>
            </div>
          </div>

        </div>

        {/* Bottom copyright & attribution */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500 text-xs">
          <p>
            © {new Date().getFullYear()} {siteConfig.companyLegalName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-xs">
            <Link to="/privacy-policy" className="hover:text-slate-400 transition-colors">Privacy</Link>
            <span>·</span>
            <Link to="/terms-and-conditions" className="hover:text-slate-400 transition-colors">Terms</Link>
          </div>
          <div className="flex items-center gap-1 text-[11px]">
            Built with <Heart className="w-3 h-3 text-red-500 fill-red-500 inline" /> for Final Year Project CSE
          </div>
        </div>
      </div>
    </footer>
  );
}

const Footer = React.memo(FooterComponent);
export default Footer;
