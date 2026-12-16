import Link from 'next/link';
import Image from 'next/image';

export default function BlogFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-slate-950 text-slate-400 font-admin text-sm border-t border-slate-800/90 mt-20">
      {/* Primary CTA Band */}
      <div className="bg-gradient-to-r from-pc-forest via-slate-950 to-slate-950 border-b border-slate-800/80 py-10 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-pc-gold text-slate-950 mb-3">
              Same-Day Long Island Delivery
            </span>
            <h3 className="font-display text-2xl sm:text-3xl font-black text-pure-white tracking-tight uppercase mb-1.5">
              Ready to Order Lab-Tested Cannabis?
            </h3>
            <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
              Shop curated flower, live rosin vapes, edibles, and concentrates delivered discreetly across Nassau and Suffolk Counties.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-pc-green hover:bg-pc-green-light text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider transition-all shadow-lg shadow-pc-green/20 active:scale-95"
            >
              <span>Shop Full Menu</span>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </Link>
            <Link
              href="/faq"
              className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-pure-white border border-slate-700 font-bold text-xs sm:text-sm transition-colors"
            >
              Delivery Zones
            </Link>
          </div>
        </div>
      </div>

      {/* Streamlined Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand Summary + Inline Hours */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-4">
            <Link href="/blog" className="inline-flex items-center">
              <Image
                src="/logo.png"
                alt="Holy Buds"
                width={170}
                height={42}
                className="h-7 w-auto object-contain"
              />
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Long Island&apos;s cannabis education journal covering strains, terpenes, dosing, and local dispensary culture.
            </p>

            {/* Compact Delivery Hours + 21+ Pill */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 font-medium">
                <span>Sun-Thu 10 AM-10 PM</span>
                <span className="text-slate-600">|</span>
                <span className="text-pc-green font-bold">Fri-Sat 10 AM-12 AM</span>
              </span>
              <span className="inline-flex items-center px-2.5 py-1.5 rounded-lg bg-slate-900 border border-pc-gold/40 text-pc-gold font-bold uppercase tracking-wider text-[10px]">
                21+ Adult-Use
              </span>
            </div>
          </div>

          {/* Journal Topics */}
          <div className="lg:col-span-3">
            <h4 className="font-bold text-pure-white text-xs uppercase tracking-wider mb-3.5">
              Journal Topics
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/blog" className="text-slate-400 hover:text-pc-green transition-colors">
                  All Articles
                </Link>
              </li>
              <li>
                <Link href="/blog?category=Cannabis+101" className="text-slate-400 hover:text-pc-green transition-colors">
                  Cannabis 101
                </Link>
              </li>
              <li>
                <Link href="/blog?category=Strain+Guides" className="text-slate-400 hover:text-pc-green transition-colors">
                  Strain Guides
                </Link>
              </li>
              <li>
                <Link href="/blog?category=Edibles+%26+Dosing" className="text-slate-400 hover:text-pc-green transition-colors">
                  Edibles &amp; Dosing
                </Link>
              </li>
              <li>
                <Link href="/blog?category=Delivery+%26+Lifestyle" className="text-slate-400 hover:text-pc-green transition-colors">
                  Delivery &amp; Lifestyle
                </Link>
              </li>
              <li>
                <Link href="/blog?category=Wellness" className="text-slate-400 hover:text-pc-green transition-colors">
                  Wellness
                </Link>
              </li>
            </ul>
          </div>

          {/* Shop Dispensary */}
          <div className="lg:col-span-2">
            <h4 className="font-bold text-pure-white text-xs uppercase tracking-wider mb-3.5">
              Shop Menu
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/menu" className="text-slate-400 hover:text-pc-green transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/menu?category=flower" className="text-slate-400 hover:text-pc-green transition-colors">
                  THC Flower
                </Link>
              </li>
              <li>
                <Link href="/menu?category=edibles" className="text-slate-400 hover:text-pc-green transition-colors">
                  Edibles
                </Link>
              </li>
              <li>
                <Link href="/menu?category=vapes" className="text-slate-400 hover:text-pc-green transition-colors">
                  Vape Carts
                </Link>
              </li>
              <li>
                <Link href="/menu?category=concentrates" className="text-slate-400 hover:text-pc-green transition-colors">
                  Concentrates
                </Link>
              </li>
              <li>
                <Link href="/menu?category=prerolls" className="text-slate-400 hover:text-pc-green transition-colors">
                  Pre-Rolls
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div className="lg:col-span-2">
            <h4 className="font-bold text-pure-white text-xs uppercase tracking-wider mb-3.5">
              Info &amp; Legal
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/faq" className="text-slate-400 hover:text-pc-green transition-colors">
                  FAQ &amp; Delivery
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-slate-400 hover:text-pc-green transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-slate-400 hover:text-pc-green transition-colors">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Compact Legal & Copyright Strip */}
        <div className="border-t border-slate-800/80 mt-10 pt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-[11px] text-slate-400/85 leading-relaxed">
          <p className="max-w-3xl">
            For informational purposes only; not medical advice. Strictly for adults 21+ with valid ID. Keep away from children and pets, and do not drive under the influence.
          </p>
          <div className="shrink-0 text-slate-500 font-medium">
            &copy; {currentYear} Holy Buds. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}
