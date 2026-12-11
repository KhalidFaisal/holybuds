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

export default function BlogClient({
  initialData,
  initialCategory = 'All',
  initialSearch = '',
  pageSize = 10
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

  const showFeatured = page === 1 && selectedCategory === 'All' && !activeSearch;
  const featuredPost = showFeatured && posts.length > 0 ? posts[0] : null;
  const standardPosts = featuredPost ? posts.slice(1) : posts;
  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);
  const pageItems = getPaginationItems(page, totalPages);

  return (
    <div className="min-h-screen bg-[#fafbfc] text-slate-900 flex flex-col selection:bg-pc-green selection:text-black">
      {/* Blog Header with Navigation & Operating Hours */}
      <BlogHeader />

      <main className="flex-1 pt-8 pb-20 relative">
        {/* Background Ambience */}
        <div className="fixed inset-0 pointer-events-none z-0">
          <div className="absolute top-16 left-1/2 -translate-x-1/2 w-[700px] h-[350px] bg-emerald-500/5 rounded-full blur-[140px]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-xs text-slate-500 mb-6">
            <Link href="/blog" className="hover:text-slate-900 transition-colors font-medium">
              Home
            </Link>
            <span>/</span>
            <span className="text-emerald-700 font-semibold">Journal &amp; Guides</span>
          </nav>

          {/* Hero Header */}
          <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-14">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-widest mb-4 shadow-xs">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
              Holy Buds Education
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4 uppercase">
              The Budtender&apos;s Journal
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Expert cannabis guides, strain genetics, dosing tips, and local Long Island dispensary culture straight from our team.
            </p>

            {/* Search Bar */}
            <div className="mt-8 max-w-xl mx-auto relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search guides, strains, terpenes, dosing..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full pl-11 pr-14 py-3.5 rounded-2xl bg-white border border-slate-200 text-slate-900 placeholder-slate-400 text-sm focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-all shadow-md"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Category Pills Bar */}
          <div ref={listTopRef} id="categories" className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-10 -mx-4 px-4 sm:mx-0 sm:px-0 sm:justify-center scroll-mt-24">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold tracking-wide transition-all shrink-0 border cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25 scale-[1.02]'
                    : 'bg-white hover:bg-slate-100 text-slate-700 hover:text-slate-900 border-slate-200 shadow-xs'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Loading State */}
          {loading && (
            <div className="py-16 text-center text-slate-500 text-sm flex items-center justify-center gap-2.5">
              <svg className="w-5 h-5 animate-spin text-emerald-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              Loading articles...
            </div>
          )}

          {/* Empty State */}
          {!loading && posts.length === 0 && (
            <div className="py-20 text-center bg-white border border-slate-200 rounded-3xl p-8 max-w-md mx-auto shadow-sm">
              <svg className="w-12 h-12 text-slate-400 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
              <h3 className="text-lg font-bold text-slate-900 mb-1">No Articles Found</h3>
              <p className="text-xs text-slate-600 mb-4">
                {activeSearch
                  ? `We could not find any articles matching "${activeSearch}". Try adjusting your search term or category filter.`
                  : 'No articles found in this category yet.'}
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-all shadow-sm cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Featured Hero Article Card */}
          {!loading && featuredPost && (
            <div className="mb-12">
              <Link
                href={`/blog/${featuredPost.slug}`}
                prefetch={false}
                className="group block relative rounded-3xl overflow-hidden border border-slate-200 bg-white hover:border-emerald-500/60 transition-all duration-300 shadow-sm hover:shadow-xl"
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 items-center">
                  {/* Image */}
                  <div className="lg:col-span-7 h-64 sm:h-80 lg:h-96 relative overflow-hidden bg-slate-100">
                    {featuredPost.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={featuredPost.coverImage}
                        alt={featuredPost.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                        Holy Buds
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:hidden" />
                    <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white shadow-sm">
                        Featured Guide
                      </span>
                      <span className="px-3 py-1 rounded-full text-[10px] font-semibold bg-white/95 backdrop-blur-md text-slate-800 border border-slate-200/80 shadow-xs">
                        {featuredPost.category}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 mb-3 font-medium">
                        <span>{featuredPost.readTime || '5 min read'}</span>
                        <span>•</span>
                        <span>
                          {new Date(featuredPost.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </span>
                      </div>

                      <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 tracking-tight group-hover:text-emerald-700 transition-colors leading-tight mb-3">
                        {featuredPost.title}
                      </h2>

                      <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed mb-6">
                        {featuredPost.excerpt}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                      <span className="text-xs font-semibold text-slate-600">
                        By {featuredPost.author || 'Holy Buds Team'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 group-hover:translate-x-1 transition-transform">
                        Read Full Article
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          )}

          {/* Standard Articles Grid */}
          {!loading && standardPosts.length > 0 && (
            <div id="latest" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-12 scroll-mt-24">
              {standardPosts.map((post) => (
                <Link
                  key={post.id || post.slug}
                  href={`/blog/${post.slug}`}
                  prefetch={false}
                  className="group flex flex-col justify-between rounded-2xl overflow-hidden border border-slate-200 bg-white hover:border-emerald-500/60 hover:shadow-xl transition-all duration-300 shadow-sm"
                >
                  <div>
                    {/* Card Cover */}
                    <div className="h-48 relative overflow-hidden bg-slate-100">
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
                        <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 font-bold">
                          Holy Buds
                        </div>
                      )}
                      <div className="absolute top-3 left-3">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/95 backdrop-blur-md text-slate-800 border border-slate-200/80 shadow-xs">
                          {post.category}
                        </span>
                      </div>
                    </div>

                    {/* Card Body */}
                    <div className="p-5 sm:p-6">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 mb-2 font-medium">
                        <span>{post.readTime || '5 min read'}</span>
                        <span>•</span>
                        <span>
                          {new Date(post.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </span>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-snug line-clamp-2 mb-2">
                        {post.title}
                      </h3>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {post.excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 text-[11px] font-medium">
                      By {post.author || 'Holy Buds'}
                    </span>
                    <span className="font-bold text-emerald-700 group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                      Read
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                      </svg>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Pagination Controls */}
          {!loading && totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4"
            >
              <p className="text-xs font-medium text-slate-500">
                Showing {startItem}-{endItem} of {total} {total === 1 ? 'article' : 'articles'}
              </p>

              <div className="flex items-center flex-wrap justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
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
                      className={`min-w-[36px] px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        item === page
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/25'
                          : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-xs'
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
                  className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-xs"
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </div>
      </main>

      {/* Blog Footer */}
      <BlogFooter />
      <AgeVerificationModal />
    </div>
  );
}
