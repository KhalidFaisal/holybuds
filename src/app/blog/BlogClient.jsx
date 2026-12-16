'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import BlogHeader from '@/components/BlogHeader';
import BlogFooter from '@/components/BlogFooter';
import AgeVerificationModal from '@/components/AgeVerificationModal';
import { getPaginationItems } from '@/lib/pagination';

const CATEGORIES = [
  'All',
  'Cannabis 101',
  'Strain Guides',
  'Edibles & Dosing',
  'Delivery & Lifestyle',
  'Wellness',
  'Travel & Laws'
];

function formatPostDate(dateValue) {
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

function pickPrimaryTag(tags, category) {
  const list = parsePostTags(tags);
  if (list.length === 0) return null;
  const catLower = (category || '').toLowerCase().trim();
  const nonRedundant = list.find((t) => t.toLowerCase().trim() !== catLower);
  return nonRedundant || list[0];
}

function formatCardExcerpt(excerpt, maxLength = 115) {
  if (!excerpt || typeof excerpt !== 'string') return '';
  const clean = excerpt.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;

  // Prefer ending cleanly at the first sentence if it fits comfortably
  const firstSentenceMatch = clean.match(/^(.+?[.!?])(?:\s|$)/);
  if (firstSentenceMatch && firstSentenceMatch[1].length >= 45 && firstSentenceMatch[1].length <= maxLength + 15) {
    return firstSentenceMatch[1];
  }

  // Otherwise trim cleanly on a word boundary
  const sliced = clean.slice(0, maxLength);
  const lastSpace = sliced.lastIndexOf(' ');
  const trimmed = (lastSpace > maxLength * 0.6 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\-–—]+$/, '').trim();
  return `${trimmed}...`;
}

export default function BlogClient({
  initialData,
  featuredPosts = [],
  initialCategory = 'All',
  initialSearch = '',
  pageSize = 12
}) {
  const [posts, setPosts] = useState(initialData?.posts || []);
  const [page, setPage] = useState(initialData?.page || 1);
  const [total, setTotal] = useState(
    typeof initialData?.total === 'number' ? initialData.total : (initialData?.posts?.length || 0)
  );
  const [totalPages, setTotalPages] = useState(initialData?.totalPages || 1);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [activeSearch, setActiveSearch] = useState(initialSearch.trim());
  const [loading, setLoading] = useState(false);

  const abortRef = useRef(null);
  const searchTimerRef = useRef(null);
  const listTopRef = useRef(null);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const syncUrlParams = (nextPage, nextCategory, nextSearch) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    if (nextPage > 1) params.set('page', String(nextPage));
    if (nextCategory && nextCategory !== 'All') params.set('category', nextCategory);
    if (nextSearch && nextSearch.trim() !== '') params.set('search', nextSearch.trim());
    const qs = params.toString();
    const targetUrl = qs ? `/blog?${qs}` : '/blog';
    window.history.replaceState(null, '', targetUrl);
  };

  const fetchPosts = async (nextPage, nextCategory, nextSearch, { scroll = false } = {}) => {
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        limit: String(pageSize)
      });
      if (nextCategory && nextCategory !== 'All') {
        params.set('category', nextCategory);
      }
      if (nextSearch && nextSearch.trim() !== '') {
        params.set('search', nextSearch.trim());
      }

      const res = await fetch(`/api/blog?${params.toString()}`, {
        signal: controller.signal
      });
      const data = await res.json();

      if (data && Array.isArray(data.posts)) {
        setPosts(data.posts);
        setPage(data.page || nextPage);
        setTotal(typeof data.total === 'number' ? data.total : data.posts.length);
        setTotalPages(data.totalPages || 1);
        setActiveSearch((nextSearch || '').trim());
        syncUrlParams(data.page || nextPage, nextCategory, nextSearch);

        if (scroll && listTopRef.current) {
          listTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        console.error('Error fetching blog posts:', err);
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  };

  const handleCategoryChange = (cat) => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSelectedCategory(cat);
    fetchPosts(1, cat, searchQuery);
  };

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => {
      fetchPosts(1, selectedCategory, value);
    }, 350);
  };

  const handleClearSearch = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSearchQuery('');
    fetchPosts(1, selectedCategory, '');
  };

  const handleResetFilters = () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    setSelectedCategory('All');
    setSearchQuery('');
    fetchPosts(1, 'All', '');
  };

  const handlePageChange = (targetPage) => {
    if (targetPage < 1 || targetPage > totalPages || targetPage === page || loading) return;
    fetchPosts(targetPage, selectedCategory, searchQuery, { scroll: true });
  };

  const showMagazineHero = page === 1 && selectedCategory === 'All' && !activeSearch;
  const heroSource = featuredPosts.length > 0 ? featuredPosts : posts;
  const leadPost = showMagazineHero && heroSource.length > 0 ? heroSource[0] : null;
  const spotlightPosts = showMagazineHero && heroSource.length >= 3 ? heroSource.slice(1, 3) : [];
  const gridPosts =
    showMagazineHero && featuredPosts.length > 0 && total <= featuredPosts.length
      ? []
      : posts;

  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);
  const pageItems = getPaginationItems(page, totalPages);

  const gridHeading = activeSearch
    ? `Results for "${activeSearch}"`
    : selectedCategory !== 'All'
      ? selectedCategory
      : page > 1
        ? `More Guides — Page ${page}`
        : 'Latest Guides';

  return (
    <div className="min-h-screen bg-white text-slate-900 font-admin flex flex-col selection:bg-pc-green selection:text-slate-950">
      {/* Blog Header (Unchanged) */}
      <BlogHeader />

      <main className="flex-1 pt-6 sm:pt-10 pb-20 relative overflow-x-clip">
        {/* Subtle Storefront Green & Gold Ambient Glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden z-0">
          <div className="absolute -top-24 left-1/4 w-[520px] h-[280px] rounded-full bg-pc-green/10 blur-[120px]" />
          <div className="absolute -top-20 right-1/4 w-[440px] h-[260px] rounded-full bg-pc-gold/10 blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Editorial Masthead */}
          <section className="pb-6 sm:pb-8 border-b border-slate-200/90">
            <nav className="flex items-center gap-2 text-xs text-slate-500 mb-4 font-medium">
              <Link href="/blog" className="hover:text-slate-950 transition-colors">
                Home
              </Link>
              <span className="text-slate-300">/</span>
              <span className="text-pc-green-dark font-bold">Journal &amp; Guides</span>
            </nav>

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-center gap-2.5 mb-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-pc-gold/50 text-slate-900 text-[11px] font-extrabold uppercase tracking-widest">
                    <span className="w-2 h-2 rounded-full bg-pc-green" />
                    Holy Buds Journal
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">
                    {total} {total === 1 ? 'Guide' : 'Guides'}
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight uppercase leading-[1.08]">
                  The Budtender&apos;s{' '}
                  <span className="text-pc-green-dark">Journal</span>
                </h1>

                <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                  Strain breakdowns, dosing guides, terpene science, and Long Island cannabis insights curated by the Holy Buds team.
                </p>
              </div>

              {/* Search Input */}
              <div className="w-full lg:w-[360px] shrink-0">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="Search strains, terpenes, dosing..."
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    aria-label="Search blog articles"
                    className="w-full pl-11 pr-16 py-3 rounded-2xl bg-white border border-slate-200 hover:border-pc-gold/70 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-pc-green focus:ring-2 focus:ring-pc-green/20 transition-all shadow-xs"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-xs font-bold text-slate-500 hover:text-slate-950 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Category Filter Strip */}
          <div
            ref={listTopRef}
            id="categories"
            className="flex items-center gap-2.5 overflow-x-auto hide-scrollbar py-6 sm:py-7 my-2 sm:my-3 mb-8 sm:mb-10 border-b border-slate-100 scroll-mt-24"
          >
            {CATEGORIES.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`px-4 py-2.5 rounded-full text-xs tracking-wide transition-all shrink-0 border cursor-pointer ${
                    isActive
                      ? 'bg-pc-green text-slate-950 border-pc-green font-black shadow-md shadow-pc-green/25 ring-2 ring-pc-green/20'
                      : 'bg-slate-50/80 text-slate-800 border-slate-200 font-bold hover:bg-amber-50 hover:border-pc-gold hover:text-slate-950'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Skeleton Loading State */}
          {loading && (
            <div className="space-y-10 animate-pulse" aria-label="Loading articles">
              {showMagazineHero && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 h-[420px] rounded-3xl bg-slate-100 border border-slate-200/80" />
                  <div className="lg:col-span-5 flex flex-col gap-5">
                    <div className="flex-1 min-h-[196px] rounded-2xl bg-slate-100 border border-slate-200/80" />
                    <div className="flex-1 min-h-[196px] rounded-2xl bg-slate-100 border border-slate-200/80" />
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div key={idx} className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
                    <div className="aspect-[16/10] bg-slate-100" />
                    <div className="p-5 space-y-3">
                      <div className="h-3 w-28 bg-slate-100 rounded" />
                      <div className="h-5 w-4/5 bg-slate-100 rounded" />
                      <div className="h-3.5 w-full bg-slate-100 rounded" />
                      <div className="h-3.5 w-2/3 bg-slate-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && posts.length === 0 && (
            <div className="py-16 px-6 text-center bg-white border border-slate-200 rounded-3xl max-w-lg mx-auto my-8 shadow-xs">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-pc-gold/40 flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-pc-gold-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </div>
              <h3 className="text-lg font-extrabold text-slate-950 mb-1.5">No Articles Found</h3>
              <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                {activeSearch
                  ? `We could not find any guides matching "${activeSearch}". Try another keyword or switch categories.`
                  : 'No articles are published in this category yet.'}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-pc-green hover:bg-pc-green-dark text-slate-950 transition-all shadow-sm cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Magazine Bento Hero (Page 1 Unfiltered) */}
          {!loading && leadPost && (
            <section className="mb-14 sm:mb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
                {/* Lead Feature Story */}
                <Link
                  href={`/blog/${leadPost.slug}`}
                  prefetch={false}
                  className={`${
                    spotlightPosts.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'
                  } group relative flex flex-col justify-end rounded-3xl overflow-hidden border border-slate-200 hover:border-pc-green transition-all duration-300 shadow-md hover:shadow-2xl hover:shadow-pc-green/10 min-h-[420px] sm:min-h-[480px] lg:min-h-[520px] bg-slate-950`}
                >
                  {leadPost.coverImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={leadPost.coverImage}
                      alt={leadPost.title}
                      loading="eager"
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-pc-forest via-slate-900 to-slate-950" />
                  )}

                  {/* Strong Multi-Stop Editorial Gradient Scrim */}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 via-[48%] to-slate-950/15" />
                  <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-slate-950/55 to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-6 left-6 right-6 z-10 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-pc-gold text-slate-950 shadow-sm">
                        Most Read
                      </span>
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/95 text-slate-900 shadow-xs">
                        {leadPost.category}
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-slate-950/80 text-pure-white backdrop-blur-xs">
                      {leadPost.readTime || '5 min read'}
                    </span>
                  </div>

                  {/* Bottom Editorial Copy */}
                  <div className="relative z-10 p-7 sm:p-9 lg:p-10">
                    <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-200 mb-3">
                      <span>{formatPostDate(leadPost.createdAt)}</span>
                      <span className="text-pc-gold">•</span>
                      <span>By {leadPost.author || 'Holy Buds Team'}</span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl lg:text-[2.1rem] font-black text-pure-white tracking-tight leading-[1.15] mb-3.5 group-hover:text-pc-green transition-colors line-clamp-3 drop-shadow-xs">
                      {leadPost.title}
                    </h2>

                    <p className="text-sm sm:text-[15px] text-slate-100 line-clamp-2 leading-relaxed max-w-2xl mb-6 drop-shadow-xs">
                      {formatCardExcerpt(leadPost.excerpt, 150)}
                    </p>

                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-pc-green group-hover:translate-x-1 transition-transform">
                      <span>Read Full Feature</span>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                      </svg>
                    </span>
                  </div>
                </Link>

                {/* Secondary Spotlight Stack */}
                {spotlightPosts.length > 0 && (
                  <div className="lg:col-span-5 flex flex-col gap-6 h-full">
                    {spotlightPosts.map((post, idx) => (
                      <Link
                        key={post.id || post.slug}
                        href={`/blog/${post.slug}`}
                        prefetch={false}
                        className="group flex-1 flex flex-col sm:flex-row rounded-2xl overflow-hidden border border-slate-200 bg-white hover:border-pc-gold hover:shadow-lg hover:shadow-pc-gold/10 transition-all duration-300"
                      >
                        {/* Thumbnail */}
                        <div className="sm:w-48 lg:w-44 xl:w-48 h-48 sm:h-auto shrink-0 relative overflow-hidden bg-slate-100">
                          {post.coverImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-400">
                              Holy Buds
                            </div>
                          )}
                          <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-950/85 text-pure-white">
                            #0{idx + 2} Most Read
                          </span>
                        </div>

                        {/* Content */}
                        <div className="p-5 sm:p-6 flex flex-col justify-between flex-1 min-w-0">
                          <div>
                            <div className="flex items-center gap-2 mb-2.5">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-50 text-slate-900 border border-pc-gold/50">
                                {post.category}
                              </span>
                              <span className="text-[11px] font-medium text-slate-500">
                                {post.readTime || '5 min read'}
                              </span>
                            </div>

                            <h3 className="text-[15px] sm:text-base font-extrabold text-slate-950 group-hover:text-pc-green-dark transition-colors leading-[1.32] line-clamp-3 mb-2">
                              {post.title}
                            </h3>

                            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                              {formatCardExcerpt(post.excerpt, 95)}
                            </p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500 font-medium">
                              {formatPostDate(post.createdAt)}
                            </span>
                            <span className="font-extrabold text-pc-green-dark inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                              Read
                              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                              </svg>
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Articles Grid Section */}
          {!loading && gridPosts.length > 0 && (
            <section id="latest" className="scroll-mt-24">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 mb-6 border-b border-slate-200/80">
                <div className="flex items-center gap-3">
                  <span className="w-1.5 h-7 rounded-full bg-gradient-to-b from-pc-green to-pc-gold" />
                  <h2 className="font-display text-xl sm:text-2xl font-black text-slate-950 uppercase tracking-tight">
                    {gridHeading}
                  </h2>
                </div>
                <p className="text-xs font-semibold text-slate-500">
                  Showing {startItem}-{endItem} of {total} {total === 1 ? 'article' : 'articles'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7 mb-12">
                {gridPosts.map((post) => {
                  const primaryTag = pickPrimaryTag(post.tags, post.category);
                  return (
                    <Link
                      key={post.id || post.slug}
                      href={`/blog/${post.slug}`}
                      prefetch={false}
                      className="group flex flex-col justify-between rounded-2xl overflow-hidden border border-slate-200/90 bg-white hover:border-pc-green/70 hover:shadow-xl hover:shadow-pc-green/10 hover:-translate-y-1 transition-all duration-300"
                    >
                      <div>
                        {/* Card Cover */}
                        <div className="aspect-[16/10] relative overflow-hidden bg-slate-100">
                          {post.coverImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold text-sm">
                              Holy Buds
                            </div>
                          )}

                          <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/95 text-slate-900 border border-pc-gold/50 shadow-xs">
                              {post.category}
                            </span>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-950/75 text-pure-white backdrop-blur-xs">
                              {post.readTime || '5 min read'}
                            </span>
                          </div>
                        </div>

                        {/* Card Body */}
                        <div className="p-5 sm:p-6">
                          <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-2.5 font-semibold">
                            <span>{formatPostDate(post.createdAt)}</span>
                            <span className="text-pc-gold">•</span>
                            <span className="truncate">{post.author || 'Holy Buds Team'}</span>
                          </div>

                          <h3 className="text-[16px] sm:text-[17px] font-extrabold text-slate-950 group-hover:text-pc-green-dark transition-colors leading-[1.32] line-clamp-3 mb-2.5">
                            {post.title}
                          </h3>

                          <p className="text-xs sm:text-[13px] text-slate-600 line-clamp-3 leading-relaxed">
                            {formatCardExcerpt(post.excerpt, 125)}
                          </p>
                        </div>
                      </div>

                      {/* Card Footer */}
                      <div className="px-5 sm:px-6 pb-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          {primaryTag ? (
                            <span className="inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 truncate max-w-[170px]">
                              {primaryTag}
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">
                              Cannabis Guide
                            </span>
                          )}
                        </div>
                        <span className="font-extrabold text-pc-green-dark group-hover:translate-x-1 transition-transform inline-flex items-center gap-1 shrink-0">
                          Read
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                          </svg>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Pagination Controls */}
          {!loading && totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              className="mt-12 sm:mt-16 pt-2"
            >
              <div className="rounded-2xl bg-slate-50/80 border border-slate-200/80 px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs font-semibold text-slate-600">
                  Showing {startItem}-{endItem} of {total} {total === 1 ? 'article' : 'articles'}
                </p>

                <div className="flex items-center flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page <= 1}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:border-pc-gold hover:bg-amber-50 hover:text-slate-950 text-slate-800 border border-slate-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                  >
                    Previous
                  </button>

                  {pageItems.map((item) =>
                    typeof item === 'string' ? (
                      <span
                        key={item}
                        className="px-2 py-2 text-xs font-semibold text-slate-400 select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handlePageChange(item)}
                        aria-current={item === page ? 'page' : undefined}
                        className={`min-w-[38px] px-3 py-2 rounded-xl text-xs border transition-all cursor-pointer ${
                          item === page
                            ? 'bg-pc-green text-slate-950 border-pc-green font-black shadow-md shadow-pc-green/25 ring-2 ring-pc-green/20'
                            : 'bg-white hover:border-pc-gold hover:bg-amber-50 hover:text-slate-950 text-slate-800 border-slate-200 font-bold shadow-xs'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= totalPages}
                    className="px-4 py-2 rounded-xl text-xs font-bold bg-white hover:border-pc-gold hover:bg-amber-50 hover:text-slate-950 text-slate-800 border border-slate-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            </nav>
          )}
        </div>
      </main>

      {/* Blog Footer (Unchanged) */}
      <BlogFooter />
      <AgeVerificationModal />
    </div>
  );
}
