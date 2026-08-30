import React from 'react';
import { Tractor, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 text-sm border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
              <Tractor className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold text-white tracking-wide">AgriConnect</span>
          </div>
          
          <p className="text-center text-slate-400 text-xs">
            © 2026 AgriConnect. Democratizing Agricultural Machinery & Smart Advisory.
          </p>

          <div className="flex items-center gap-1 text-xs text-slate-500">
            Built with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500 inline" /> for Final Year Project CSE
          </div>
        </div>
      </div>
    </footer>
  );
}
