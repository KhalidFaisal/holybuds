'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import BlogHeader from '@/components/BlogHeader';
import BlogFooter from '@/components/BlogFooter';
import AgeVerificationModal from '@/components/AgeVerificationModal';

function formatPostDate(dateValue) {
  if (!dateValue) return '';
  try {
    return new Date(dateValue).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return '';
  }
}

function formatShortDate(dateValue) {
  if (!dateValue) return '';
  try {
    return new Date(dateValue).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } catch {
    return '';
  }
}

function parsePostTags(tags) {
  if (!tags) return [];
  if (Array.isArray(tags)) return tags.filter(Boolean);
  if (typeof tags === 'string') {
    try {
      const parsed = JSON.parse(tags);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function formatCardExcerpt(excerpt, maxLength = 110) {
  if (!excerpt || typeof excerpt !== 'string') return '';
  const clean = excerpt.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;

  const firstSentenceMatch = clean.match(/^(.+?[.!?])(?:\s|$)/);
  if (firstSentenceMatch && firstSentenceMatch[1].length >= 45 && firstSentenceMatch[1].length <= maxLength + 15) {
    return firstSentenceMatch[1];
  }

  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = (lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\-–—]+$/, '').trim();
  return `${trimmed}...`;
}

function slugifyHeading(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function extractH2Headings(markdown) {
  if (!markdown || typeof markdown !== 'string') return [];
  const headings = [];
  const seen = new Map();
  const lines = markdown.split(/\r?\n/);

  for (const line of lines) {
    const match = line.match(/^##\s+(.+?)\s*#*$/);
    if (match) {
      const rawText = match[1].replace(/[*_`[\]]/g, '').trim();
      if (!rawText) continue;
      const baseId = slugifyHeading(rawText) || `section-${headings.length + 1}`;
      const count = seen.get(baseId) || 0;
      seen.set(baseId, count + 1);
      const id = count > 0 ? `${baseId}-${count + 1}` : baseId;
      headings.push({ id, text: rawText });
    }
  }
  return headings;
}

function getNodeText(node) {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join('');
  if (node && typeof node === 'object' && node.props?.children) {
    return getNodeText(node.props.children);
  }
  return '';
}

export default function BlogPostClient({ post, related = [] }) {
  const [copied, setCopied] = useState(false);
  const [readProgress, setReadProgress] = useState(0);

  const headings = useMemo(() => extractH2Headings(post.content), [post.content]);
  const tags = useMemo(() => parsePostTags(post.tags), [post.tags]);

  useEffect(() => {
    const handleScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const scrollHeight = doc.scrollHeight - window.innerHeight;
      if (scrollHeight <= 0) {
        setReadProgress(0);
        return;
      }
      const pct = Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100));
      setReadProgress(pct);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const shareOnTwitter = () => {
    if (typeof window !== 'undefined') {
      const url = encodeURIComponent(window.location.href);
      const text = encodeURIComponent(`${post.title} via @HolyBudsNY`);
      window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank', 'noopener,noreferrer');
    }
  };

  const shareViaSms = () => {
    if (typeof window !== 'undefined') {
      const text = encodeURIComponent(`Check out this guide from Holy Buds: ${post.title} - ${window.location.href}`);
      window.open(`sms:?&body=${text}`, '_blank');
    }
  };

  // Keep consistent heading IDs matching extractH2Headings
  const headingIdQueue = headings.map((h) => h.id);
  let headingIdx = 0;

  return (
    <div className="min-h-screen bg-white text-slate-900 font-admin flex flex-col selection:bg-pc-green selection:text-slate-950">
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-[3px] z-[60] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-pc-green via-pc-green to-pc-gold transition-[width] duration-150 ease-out"
          style={{ width: `${readProgress}%` }}
        />
      </div>

      {/* Blog Navigation Header */}
      <BlogHeader />

      <article className="flex-1 pt-6 sm:pt-10 pb-20 relative overflow-x-clip">
        {/* Subtle Storefront Green & Gold Ambient Glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden z-0">
          <div className="absolute -top-24 left-1/4 w-[520px] h-[280px] rounded-full bg-pc-green/10 blur-[120px]" />
          <div className="absolute -top-20 right-1/4 w-[440px] h-[260px] rounded-full bg-pc-gold/10 blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6 overflow-x-auto whitespace-nowrap font-medium">
            <Link href="/blog" className="hover:text-slate-950 transition-colors">
              Home
            </Link>
            <span className="text-slate-300">/</span>
            <Link href="/blog" className="hover:text-slate-950 transition-colors">
              Journal
            </Link>
            <span className="text-slate-300">/</span>
            <Link
              href={`/blog?category=${encodeURIComponent(post.category || 'All')}`}
              className="text-pc-green-dark hover:underline font-bold truncate max-w-[220px] sm:max-w-none"
            >
              {post.category}
            </Link>
          </nav>

          {/* Editorial Article Header */}
          <header className="max-w-4xl mb-8 sm:mb-10">
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <Link
                href={`/blog?category=${encodeURIComponent(post.category || 'All')}`}
                className="px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-amber-50 border border-pc-gold/60 text-slate-900 hover:bg-pc-gold hover:border-pc-gold transition-colors"
              >
                {post.category}
              </Link>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                {post.readTime || '5 min read'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs font-semibold text-slate-500">
                {formatPostDate(post.createdAt)}
              </span>
              {typeof post.views === 'number' && post.views > 0 && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="text-xs font-semibold text-slate-500">
                    {post.views.toLocaleString()} {post.views === 1 ? 'read' : 'reads'}
                  </span>
                </>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[3rem] font-black text-slate-950 tracking-tight leading-[1.1] mb-5">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">
              {post.excerpt}
            </p>

            {/* Author & Share Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-y border-slate-200/90">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-pc-green/15 border border-pc-green/40 flex items-center justify-center text-pc-green-dark font-black text-xs uppercase shadow-xs">
                  HB
                </div>
                <div>
                  <div className="text-sm font-extrabold text-slate-950">
                    {post.author || 'Holy Buds Editorial'}
                  </div>
                  <div className="text-xs text-slate-500 font-medium">
                    Long Island Cannabis Specialists
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs ${
                    copied
                      ? 'bg-pc-green text-slate-950 border-pc-green'
                      : 'bg-white hover:border-pc-gold hover:bg-amber-50/40 border-slate-200 text-slate-800'
                  }`}
                  title="Copy Link"
                >
                  {copied ? (
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 text-pc-green-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
                    </svg>
                  )}
                  <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
                </button>

                <button
                  type="button"
                  onClick={shareOnTwitter}
                  className="p-2 rounded-xl bg-white hover:border-pc-gold hover:bg-amber-50/40 border border-slate-200 text-slate-700 hover:text-slate-950 transition-all shadow-xs cursor-pointer"
                  title="Share on X"
                  aria-label="Share on X"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={shareViaSms}
                  className="p-2 rounded-xl bg-white hover:border-pc-gold hover:bg-amber-50/40 border border-slate-200 text-slate-700 hover:text-slate-950 transition-all sm:hidden shadow-xs cursor-pointer"
                  title="Share via SMS"
                  aria-label="Share via SMS"
                >
                  <svg className="w-4 h-4 text-pc-green-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.502 49.188 49.188 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v5.018Z" />
                  </svg>
                </button>
              </div>
            </div>
          </header>

          {/* Hero Cover Image */}
          {post.coverImage && (
            <div className="mb-10 sm:mb-12 rounded-3xl overflow-hidden border border-slate-200 shadow-lg bg-slate-100 aspect-[16/9] max-h-[540px] w-full relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={post.coverImage}
                alt={post.title}
                loading="eager"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Two-Column Editorial Reading Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Main Article Body */}
            <div className="lg:col-span-8 min-w-0">
              {/* Mobile Collapsible Table of Contents */}
              {headings.length > 1 && (
                <details className="lg:hidden mb-8 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 group">
                  <summary className="text-xs font-extrabold uppercase tracking-wider text-slate-900 cursor-pointer flex items-center justify-between list-none">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-pc-green" />
                      In This Guide ({headings.length} sections)
                    </span>
                    <svg className="w-4 h-4 text-slate-500 transition-transform group-open:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                    </svg>
                  </summary>
                  <ol className="mt-3 pt-3 border-t border-slate-200 space-y-2 text-xs">
                    {headings.map((h, i) => (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          className="flex items-start gap-2 text-slate-700 hover:text-pc-green-dark font-semibold py-0.5 transition-colors"
                        >
                          <span className="text-pc-gold-dark font-mono font-bold shrink-0">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>{h.text}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </details>
              )}

              {/* Markdown Content */}
              <div className="max-w-none mb-12">
                <ReactMarkdown
                  components={{
                    h2: ({ children, ...props }) => {
                      const assignedId =
                        headingIdQueue[headingIdx++] ||
                        slugifyHeading(getNodeText(children));
                      return (
                        <h2
                          id={assignedId}
                          className="scroll-mt-28 text-2xl sm:text-[1.75rem] font-black text-slate-950 mt-12 mb-5 pb-3 border-b border-slate-200/80 flex items-center gap-3 tracking-tight"
                          {...props}
                        >
                          <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-pc-green to-pc-gold shrink-0" />
                          <span>{children}</span>
                        </h2>
                      );
                    },
                    h3: ({ ...props }) => (
                      <h3
                        className="text-lg sm:text-xl font-extrabold text-slate-900 mt-8 mb-3 tracking-tight"
                        {...props}
                      />
                    ),
                    p: ({ ...props }) => (
                      <p
                        className="text-slate-700 text-base sm:text-[17px] leading-[1.82] mb-6 font-normal"
                        {...props}
                      />
                    ),
                    ul: ({ ...props }) => (
                      <ul
                        className="space-y-3 mb-7 list-disc pl-6 text-slate-700 text-base sm:text-[17px] leading-relaxed marker:text-pc-green-dark"
                        {...props}
                      />
                    ),
                    ol: ({ ...props }) => (
                      <ol
                        className="space-y-3 mb-7 list-decimal pl-6 text-slate-700 text-base sm:text-[17px] leading-relaxed marker:text-pc-gold-dark marker:font-bold"
                        {...props}
                      />
                    ),
                    li: ({ ...props }) => (
                      <li className="text-slate-700 pl-1" {...props} />
                    ),
                    blockquote: ({ ...props }) => (
                      <blockquote
                        className="border-l-4 border-pc-gold bg-amber-50/60 border border-pc-gold/30 p-5 sm:p-6 rounded-r-2xl text-slate-800 my-8 text-base leading-relaxed shadow-xs"
                        {...props}
                      />
                    ),
                    a: ({ href, children, ...props }) => (
                      <Link
                        href={href || '#'}
                        prefetch={false}
                        className="text-pc-green-dark hover:text-pc-forest font-bold underline decoration-pc-green/50 underline-offset-4 hover:decoration-pc-green transition-colors"
                        {...props}
                      >
                        {children}
                      </Link>
                    ),
                    strong: ({ ...props }) => (
                      <strong className="text-slate-950 font-bold" {...props} />
                    ),
                    code: ({ ...props }) => (
                      <code
                        className="px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-900 font-mono text-sm"
                        {...props}
                      />
                    ),
                    hr: () => <hr className="my-10 border-slate-200" />
                  }}
                >
                  {post.content}
                </ReactMarkdown>
              </div>

              {/* Topic Tags Footer */}
              {tags.length > 0 && (
                <div className="pt-6 pb-8 border-t border-slate-200/80 flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mr-1">
                    Topics:
                  </span>
                  {tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog?search=${encodeURIComponent(tag)}`}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-slate-950 border border-slate-200 hover:border-pc-gold/60 transition-colors"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              )}

              {/* In-Article Storefront Conversion Callout */}
              <div className="rounded-3xl border border-pc-gold/40 bg-gradient-to-br from-slate-950 via-pc-forest to-slate-950 p-7 sm:p-10 mb-8 shadow-xl relative overflow-hidden">
                <div className="pointer-events-none absolute -top-20 -right-20 w-64 h-64 rounded-full bg-pc-green/15 blur-3xl" />
                <div className="relative z-10 max-w-xl">
                  <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-pc-gold text-slate-950 mb-3">
                    Direct Long Island Delivery
                  </span>
                  <h3 className="font-display text-2xl sm:text-3xl font-black text-pure-white tracking-tight uppercase mb-2.5">
                    Ready to Experience Holy Buds?
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed mb-6">
                    Browse our live menu of curated flower, live resin vapes, solventless hash rosin, and artisanal edibles. Same-day discreet delivery across Nassau and Suffolk Counties.
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/menu"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-xs sm:text-sm font-black uppercase tracking-wider bg-pc-green hover:bg-pc-green-light text-slate-950 transition-all shadow-lg shadow-pc-green/20 active:scale-95"
                    >
                      <span>Shop Live Menu</span>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                      </svg>
                    </Link>
                    <Link
                      href="/blog"
                      className="inline-flex items-center gap-1.5 px-5 py-3 rounded-xl text-xs sm:text-sm font-bold bg-slate-900/80 hover:bg-slate-800 text-pure-white border border-slate-700 transition-colors"
                    >
                      Back to Journal
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Sticky Editorial Sidebar (Desktop) */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
              {/* Table of Contents */}
              {headings.length > 1 && (
                <div className="hidden lg:block rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                  <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
                    <span className="w-2 h-2 rounded-full bg-pc-green" />
                    <h2 className="text-xs font-black uppercase tracking-widest text-slate-900">
                      In This Guide
                    </h2>
                  </div>
                  <ol className="space-y-2.5 text-xs">
                    {headings.map((h, i) => (
                      <li key={h.id}>
                        <a
                          href={`#${h.id}`}
                          className="group flex items-start gap-2.5 text-slate-600 hover:text-pc-green-dark font-semibold leading-snug transition-colors"
                        >
                          <span className="text-[11px] font-mono font-bold text-pc-gold-dark group-hover:text-pc-green-dark shrink-0 mt-0.5">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span>{h.text}</span>
                        </a>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Quick Shop & Hours Card */}
              <div className="rounded-2xl border border-pc-gold/50 bg-amber-50/40 p-6">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-pc-gold text-slate-950 mb-3">
                  Same-Day Delivery
                </span>
                <h3 className="text-lg font-black text-slate-950 leading-snug mb-2">
                  Lab-Tested Cannabis Across Long Island
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  Order online for fast, discreet delivery or pickup. Open late on weekends.
                </p>

                <div className="rounded-xl bg-white border border-slate-200 p-3.5 mb-4 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Sun - Thu</span>
                    <span className="text-slate-900 font-bold">10 AM - 10 PM</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Fri - Sat</span>
                    <span className="text-pc-green-dark font-extrabold">10 AM - 12 AM</span>
                  </div>
                </div>

                <Link
                  href="/menu"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-pc-green hover:bg-pc-green-dark text-slate-950 transition-all shadow-sm"
                >
                  <span>Browse Menu</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                  </svg>
                </Link>
              </div>
            </aside>
          </div>

          {/* Related Articles Section */}
          {related.length > 0 && (
            <section className="mt-16 pt-12 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-pc-green to-pc-gold" />
                  <h2 className="font-display text-xl sm:text-2xl font-black text-slate-950 tracking-tight uppercase">
                    More From Our Journal
                  </h2>
                </div>
                <Link
                  href="/blog"
                  className="text-xs font-extrabold text-pc-green-dark hover:underline inline-flex items-center gap-1"
                >
                  <span>View All Guides</span>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                  </svg>
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {related.map((relPost) => (
                  <Link
                    key={relPost.slug}
                    href={`/blog/${relPost.slug}`}
                    prefetch={false}
                    className="group flex flex-col justify-between rounded-2xl overflow-hidden border border-slate-200 bg-white hover:border-pc-green/70 hover:shadow-xl hover:shadow-pc-green/10 hover:-translate-y-1 transition-all duration-300"
                  >
                    <div>
                      <div className="aspect-[16/10] relative overflow-hidden bg-slate-100">
                        {relPost.coverImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={relPost.coverImage}
                            alt={relPost.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400 font-bold">
                            Holy Buds
                          </div>
                        )}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/95 text-slate-900 border border-pc-gold/50 shadow-xs">
                            {relPost.category}
                          </span>
                          {relPost.readTime && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/75 text-pure-white">
                              {relPost.readTime}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-5">
                        {relPost.createdAt && (
                          <div className="text-[11px] text-slate-500 font-semibold mb-1.5">
                            {formatShortDate(relPost.createdAt)}
                          </div>
                        )}
                        <h3 className="text-[16px] font-extrabold text-slate-950 group-hover:text-pc-green-dark transition-colors line-clamp-3 leading-[1.32] mb-2">
                          {relPost.title}
                        </h3>
                        {relPost.excerpt && (
                          <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                            {formatCardExcerpt(relPost.excerpt, 110)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-[11px] font-medium text-slate-500">Holy Buds Journal</span>
                      <span className="font-extrabold text-pc-green-dark group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                        Read
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                        </svg>
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </article>

      {/* Blog Footer */}
      <BlogFooter />
      <AgeVerificationModal />
    </div>
  );
}
