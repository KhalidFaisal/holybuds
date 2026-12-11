'use client';

import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { getPaginationItems } from '@/lib/pagination';

const PAGE_SIZE = 15;

export default function BlogsManagementClient() {
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPosts, setTotalPosts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Custom generation inputs
  const [customTopic, setCustomTopic] = useState('');
  const [customCategory, setCustomCategory] = useState('Cannabis 101');

  // Neodymium API Key settings state
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [isKeyConfigured, setIsKeyConfigured] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [keyMsg, setKeyMsg] = useState('');

  // Automated Schedule settings state
  const [autoBlogEnabled, setAutoBlogEnabled] = useState(false);
  const [autoBlogIntervalHours, setAutoBlogIntervalHours] = useState(24);
  const [autoBlogLastRun, setAutoBlogLastRun] = useState(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [scheduleMsg, setScheduleMsg] = useState('');
  const [cronCopied, setCronCopied] = useState(false);

  // Edit Article Modal state
  const [editingPost, setEditingPost] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [generatingImage, setGeneratingImage] = useState(false);
  const [imageGenError, setImageGenError] = useState('');
  const [editTab, setEditTab] = useState('edit'); // 'edit' | 'preview'

  // Fetch blogs on manual refresh or page change
  const fetchBlogs = async (targetPage = page) => {
    setLoading(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
      const headers = {};
      if (token && token !== 'null' && token !== 'undefined') {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(`/api/blog?includeUnpublished=true&page=${targetPage}&limit=${PAGE_SIZE}`, {
        headers,
        credentials: 'include'
      });
      const data = await res.json();
      if (data.posts) {
        setPosts(data.posts);
        setTotalPosts(typeof data.total === 'number' ? data.total : data.posts.length);
        setTotalPages(data.totalPages || 1);
        setPage(data.page || targetPage);
      }
    } catch (err) {
      console.error('Failed to load blog posts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    async function initializeDashboard() {
      const token = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null;
      const headers = {};
      if (token && token !== 'null' && token !== 'undefined') {
        headers['Authorization'] = `Bearer ${token}`;
      }

      try {
        const res = await fetch(`/api/blog?includeUnpublished=true&page=1&limit=${PAGE_SIZE}`, {
          headers,
          credentials: 'include'
        });
        const data = await res.json();
        if (active && data.posts) {
          setPosts(data.posts);
          setTotalPosts(typeof data.total === 'number' ? data.total : data.posts.length);
          setTotalPages(data.totalPages || 1);
          setPage(data.page || 1);
        }
      } catch (err) {
        console.error('Failed to load blog posts:', err);
      } finally {
        if (active) setLoading(false);
      }

      try {
        const res = await fetch('/api/admin/settings', {
          headers,
          credentials: 'include'
        });
        if (res.ok && active) {
          const data = await res.json();
          if (data.neodymiumApiKey && data.neodymiumApiKey !== '') {
            setIsKeyConfigured(true);
          }
          if (data.autoBlogEnabled !== undefined) {
            setAutoBlogEnabled(Boolean(data.autoBlogEnabled));
          }
          if (data.autoBlogIntervalHours !== undefined) {
            setAutoBlogIntervalHours(parseInt(data.autoBlogIntervalHours, 10) || 24);
          }
          if (data.autoBlogLastRun !== undefined) {
            setAutoBlogLastRun(data.autoBlogLastRun);
          }
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      }
    }

    initializeDashboard();
    return () => {
      active = false;
    };
  }, []);

  // Helper to build headers with token
  const getAuthHeaders = () => {
    const headers = { 'Content-Type': 'application/json' };
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('admin_token');
      if (token && token !== 'null' && token !== 'undefined') {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }
    return headers;
  };

  // Save Neodymium API Key
  const handleSaveApiKey = async (e) => {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;

    setSavingKey(true);
    setKeyMsg('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          neodymiumApiKey: apiKeyInput.trim()
        })
      });

      const d = await res.json().catch(() => ({}));
      if (res.ok) {
        setIsKeyConfigured(true);
        setApiKeyInput('');
        setKeyMsg('Neodymium API Key saved successfully');
        setTimeout(() => setKeyMsg(''), 4000);
      } else {
        setKeyMsg(d.error || `Failed to save API key (Status: ${res.status})`);
      }
    } catch (err) {
      console.error('Error saving API key:', err);
      setKeyMsg(err.message || 'Error saving API key');
    } finally {
      setSavingKey(false);
    }
  };

  // Save Automated Schedule settings
  const handleSaveSchedule = async (newEnabled, newInterval) => {
    setSavingSchedule(true);
    setScheduleMsg('');
    try {
      const payload = {
        autoBlogEnabled: newEnabled !== undefined ? newEnabled : autoBlogEnabled,
        autoBlogIntervalHours: newInterval !== undefined ? newInterval : autoBlogIntervalHours
      };

      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setScheduleMsg('Automated schedule saved');
        setTimeout(() => setScheduleMsg(''), 3500);
      } else {
        setScheduleMsg('Failed to update schedule');
      }
    } catch (err) {
      console.error('Error updating schedule:', err);
      setScheduleMsg('Error updating schedule');
    } finally {
      setSavingSchedule(false);
    }
  };

  // Generate article (1-click or custom)
  const handleGenerate = async (topic = '', category = '') => {
    setGenerating(true);
    setError('');
    setSuccessMsg('');
    setGenerationStep('Connecting to Neodymium AI Proxy...');

    try {
      setGenerationStep('Generating in-depth cannabis educational content...');

      const res = await fetch('/api/blog/generate', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          topic: topic.trim() || undefined,
          category: category || undefined
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Generation failed');
      }

      setGenerationStep('Finalizing and publishing article...');
      setSuccessMsg(`Published: "${data.post?.title || 'New Blog Post'}"`);
      if (topic) setCustomTopic('');
      await fetchBlogs(1);
    } catch (err) {
      setError(err.message || 'An error occurred during blog generation.');
    } finally {
      setGenerating(false);
      setGenerationStep('');
    }
  };

  // Toggle publish
  const handleTogglePublish = async (id, currentStatus) => {
    try {
      const res = await fetch('/api/blog', {
        method: 'PATCH',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          id,
          published: !currentStatus
        })
      });

      if (res.ok) {
        setPosts((prev) =>
          prev.map((p) => (p.id === id ? { ...p, published: !currentStatus } : p))
        );
      }
    } catch (err) {
      console.error('Failed to toggle publish status:', err);
    }
  };

  // Delete post
  const handleDeletePost = async (id, title) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;

    try {
      const res = await fetch(`/api/blog?id=${id}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
        credentials: 'include'
      });

      if (res.ok) {
        const remainingOnPage = posts.filter((p) => p.id !== id);
        setPosts(remainingOnPage);
        setTotalPosts((prev) => Math.max(0, prev - 1));
        if (remainingOnPage.length === 0 && page > 1) {
          await fetchBlogs(page - 1);
        }
      }
    } catch (err) {
      console.error('Failed to delete post:', err);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (post) => {
    setEditingPost({
      id: post.id,
      title: post.title || '',
      slug: post.slug || '',
      category: post.category || 'Cannabis 101',
      excerpt: post.excerpt || '',
      readTime: post.readTime || '5 min read',
      coverImage: post.coverImage || '',
      content: post.content || '',
      published: Boolean(post.published),
      seoTitle: post.seoTitle || post.title || '',
      seoDescription: post.seoDescription || post.excerpt || ''
    });
    setImageGenError('');
    setEditTab('edit');
  };

  // Generate Cover Image on demand via /v1/images/generations
  const handleGenerateCoverImage = async () => {
    if (!editingPost || !editingPost.title.trim()) {
      setImageGenError('Please provide an article title before generating a cover image.');
      return;
    }

    setGeneratingImage(true);
    setImageGenError('');
    try {
      const res = await fetch('/api/blog/generate-image', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          title: editingPost.title,
          category: editingPost.category,
          slug: editingPost.slug
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate cover image');
      }

      setEditingPost((prev) => ({
        ...prev,
        coverImage: data.url
      }));
    } catch (err) {
      console.error('Image generation error:', err);
      setImageGenError(err.message || 'Image generation failed');
    } finally {
      setGeneratingImage(false);
    }
  };

  // Save Edited Post
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingPost || !editingPost.title.trim()) return;

    setSavingEdit(true);
    setError('');
    try {
      const res = await fetch('/api/blog', {
        method: 'PUT',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(editingPost)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save changes');
      }

      setPosts((prev) =>
        prev.map((p) => (p.id === editingPost.id ? { ...p, ...editingPost } : p))
      );
      setSuccessMsg(`Saved changes to "${editingPost.title}"`);
      setEditingPost(null);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setError(err.message || 'Error updating article');
    } finally {
      setSavingEdit(false);
    }
  };

  const copyCronUrl = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/api/cron/blog`;
      navigator.clipboard.writeText(url);
      setCronCopied(true);
      setTimeout(() => setCronCopied(false), 2500);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Top Banner / Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-pc-border/60 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center gap-3">
            Blog &amp; AI Content Publisher
          </h1>
          <p className="text-sm text-pc-muted mt-1">
            Automated cannabis educational articles, strain breakdowns, and Long Island delivery guides.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <a
            href="/blog"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-white border border-pc-border transition-all flex items-center gap-2"
          >
            <svg className="w-4 h-4 text-pc-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
            </svg>
            View Public Blog (/blog)
          </a>
          <button
            type="button"
            onClick={() => fetchBlogs(page)}
            disabled={loading}
            className="p-2 rounded-xl bg-pc-card hover:bg-pc-border/60 text-pc-muted hover:text-white border border-pc-border transition-all cursor-pointer"
            title="Refresh"
          >
            <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          </button>
        </div>
      </div>

      {/* Status Messages */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-start gap-3">
          <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
          <div>
            <div className="font-bold">Error</div>
            <div>{error}</div>
          </div>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-pc-green/10 border border-pc-green/30 text-pc-green text-sm flex items-start gap-3">
          <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
          <div>
            <div className="font-bold">Success</div>
            <div>{successMsg}</div>
          </div>
        </div>
      )}

      {/* Grid: AI Generator + API Key + Auto-Publish Schedule Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Card 1 & 2: AI Publisher (2 cols) */}
        <div className="lg:col-span-2 glass-card p-6 border border-pc-border rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-pc-green animate-pulse" />
                AI Auto-Generator (Neodymium)
              </h2>
              <p className="text-xs text-pc-muted mt-0.5">
                Automatically writes 800+ word SEO articles with markdown headings, FAQs, and product links without duplicates.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wider uppercase bg-pc-green/10 border border-pc-green/30 text-pc-green">
              Model: auto
            </span>
          </div>

          {/* 1-Click Fast Button */}
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Instant 1-Click Publishing</div>
              <div className="text-xs text-pc-muted">
                Picks the next trending cannabis topic, verifies uniqueness, and publishes immediately.
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={generating}
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-pc-green hover:bg-[#1db326] text-black transition-all shadow-lg shadow-pc-green/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              {generating ? (
                <>
                  <svg className="w-4 h-4 animate-spin text-black" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
                  </svg>
                  <span>Generate Next Article</span>
                </>
              )}
            </button>
          </div>

          {/* Custom Prompt Form */}
          <div className="space-y-3 pt-2 border-t border-pc-border/40">
            <div className="text-xs font-bold uppercase tracking-wider text-pc-muted">
              Or Specify Custom Topic
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                placeholder="e.g. Best weed strains for outdoor concerts..."
                value={customTopic}
                onChange={(e) => setCustomTopic(e.target.value)}
                disabled={generating}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm placeholder-pc-muted/60 focus:outline-none focus:border-pc-green transition-all"
              />
              <select
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                disabled={generating}
                className="px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green transition-all"
              >
                <option value="Cannabis 101">Cannabis 101</option>
                <option value="Strain Guides">Strain Guides</option>
                <option value="Edibles &amp; Dosing">Edibles &amp; Dosing</option>
                <option value="Delivery &amp; Lifestyle">Delivery &amp; Lifestyle</option>
                <option value="Wellness">Wellness</option>
              </select>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => handleGenerate(customTopic, customCategory)}
                disabled={generating || !customTopic.trim()}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-pc-border transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Generate Custom Article
              </button>
            </div>
          </div>

          {/* Live Progress State */}
          {generating && (
            <div className="mt-4 p-3.5 rounded-xl bg-pc-green/10 border border-pc-green/30 text-xs text-pc-green flex items-center gap-3 animate-pulse">
              <svg className="w-4 h-4 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
              <span>{generationStep || 'Working with Neodymium AI...'}</span>
            </div>
          )}
        </div>

        {/* Card 3: Neodymium API Configuration */}
        <div className="glass-card p-6 border border-pc-border rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-white">Neodymium API</h2>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                  isKeyConfigured
                    ? 'bg-pc-green/20 text-pc-green border border-pc-green/40'
                    : 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                }`}
              >
                {isKeyConfigured ? 'Connected' : 'Missing Key'}
              </span>
            </div>
            <p className="text-xs text-pc-muted mb-4">
              Connect your unified API key (<code className="text-pc-green">freellmapi-25...</code>) to authenticate requests to the Neodymium proxy.
            </p>

            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <input
                type="password"
                placeholder={isKeyConfigured ? '••••••••••••••••••••••••' : 'Enter freellmapi-... key'}
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-xs placeholder-pc-muted/50 focus:outline-none focus:border-pc-green transition-all"
              />
              <button
                type="submit"
                disabled={savingKey || !apiKeyInput.trim()}
                className="w-full py-2.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-pc-border transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {savingKey ? 'Saving...' : 'Update API Key'}
              </button>
            </form>

            {keyMsg && (
              <p className="text-[11px] text-pc-green mt-2 text-center font-medium">
                {keyMsg}
              </p>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-pc-border/40 text-[11px] text-pc-muted space-y-1">
            <div className="flex justify-between">
              <span>Text Endpoint:</span>
              <span className="text-white font-mono text-[10px]">/v1/chat/completions</span>
            </div>
            <div className="flex justify-between">
              <span>Image Endpoint:</span>
              <span className="text-white font-mono text-[10px]">/v1/images/generations</span>
            </div>
            <div className="flex justify-between">
              <span>Model Routing:</span>
              <span className="text-pc-green font-mono text-[10px]">auto</span>
            </div>
          </div>
        </div>
      </div>

      {/* Automated Publishing Schedule Card */}
      <div className="glass-card p-6 border border-pc-border rounded-2xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-pc-border/60">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <svg className="w-5 h-5 text-pc-green" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Automated Publishing Schedule
            </h2>
            <p className="text-xs text-pc-muted mt-1">
              Automatically generate fresh, unique cannabis articles on a recurring time interval.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-pc-muted">Auto-Generation:</span>
            <button
              type="button"
              onClick={() => {
                const nextVal = !autoBlogEnabled;
                setAutoBlogEnabled(nextVal);
                handleSaveSchedule(nextVal, autoBlogIntervalHours);
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                autoBlogEnabled ? 'bg-pc-green' : 'bg-white/10'
              }`}
              role="switch"
              aria-checked={autoBlogEnabled}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-black shadow-lg ring-0 transition duration-200 ease-in-out ${
                  autoBlogEnabled ? 'translate-x-5 bg-black' : 'translate-x-0 bg-white'
                }`}
              />
            </button>
            <span className={`text-xs font-bold uppercase tracking-wider ${autoBlogEnabled ? 'text-pc-green' : 'text-pc-muted'}`}>
              {autoBlogEnabled ? 'Enabled' : 'Paused'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5">
          {/* Interval Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-2">
              Publishing Frequency
            </label>
            <select
              value={autoBlogIntervalHours}
              onChange={(e) => {
                const nextHours = parseInt(e.target.value, 10);
                setAutoBlogIntervalHours(nextHours);
                handleSaveSchedule(autoBlogEnabled, nextHours);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green transition-all cursor-pointer"
            >
              <option value={6}>Every 6 Hours (4 articles/day)</option>
              <option value={12}>Every 12 Hours (2 articles/day)</option>
              <option value={24}>Every 24 Hours (1 article/day - Recommended)</option>
              <option value={48}>Every 48 Hours (Every 2 days)</option>
              <option value={168}>Every 7 Days (Weekly)</option>
            </select>
            <p className="text-[11px] text-pc-muted/70 mt-1.5">
              The AI verifies topic uniqueness and skips duplicate themes before generating.
            </p>
          </div>

          {/* Last Run Status */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-2">
              Last Automatic Run
            </label>
            <div className="px-3.5 py-2.5 rounded-xl bg-white/[0.02] border border-pc-border text-sm text-white flex items-center justify-between">
              <span>
                {autoBlogLastRun
                  ? new Date(autoBlogLastRun).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                      hour12: true
                    })
                  : 'Never run'}
              </span>
              <span className="w-2 h-2 rounded-full bg-pc-green" />
            </div>
            {scheduleMsg && (
              <p className="text-[11px] text-pc-green mt-1.5 font-medium">
                {scheduleMsg}
              </p>
            )}
          </div>

          {/* Webhook & Trigger Endpoint */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-2">
              Cron Webhook Endpoint
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value="/api/cron/blog"
                className="w-full px-3 py-2 rounded-xl bg-pc-dark border border-pc-border text-pc-muted text-xs font-mono select-all focus:outline-none"
              />
              <button
                type="button"
                onClick={copyCronUrl}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white border border-pc-border transition-all shrink-0 cursor-pointer"
                title="Copy Full URL"
              >
                {cronCopied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="text-[11px] text-pc-muted/70 mt-1.5">
              Ping this endpoint from Vercel Cron or GitHub Actions with <code className="text-pc-green font-mono">Authorization: Bearer CRON_SECRET</code>.
            </p>
          </div>
        </div>
      </div>

      {/* Articles Table Section */}
      <div className="glass-card border border-pc-border rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-pc-border/60 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-bold text-white">All Published Articles</h3>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-white/5 border border-pc-border text-pc-muted">
              {totalPosts} {totalPosts === 1 ? 'article' : 'articles'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-pc-muted text-sm flex items-center justify-center gap-2">
            <svg className="w-4 h-4 animate-spin text-pc-green" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
            </svg>
            Loading articles...
          </div>
        ) : posts.length === 0 ? (
          <div className="p-12 text-center text-pc-muted text-sm space-y-2">
            <div>No articles found yet.</div>
            <p className="text-xs text-pc-muted/70">
              Click &quot;Generate Next Article&quot; above to publish your first automated blog post.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-pc-muted">
              <thead className="bg-white/[0.02] text-xs font-semibold uppercase tracking-wider text-pc-muted/70 border-b border-pc-border/50">
                <tr>
                  <th className="py-3.5 px-4">Article</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Read Time</th>
                  <th className="py-3.5 px-4 text-center">Views</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-pc-border/40">
                {posts.map((post) => (
                  <tr key={post.id || post.slug} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-lg bg-pc-card border border-pc-border/60 overflow-hidden shrink-0">
                          {post.coverImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={post.coverImage}
                              alt={post.title}
                              loading="lazy"
                              decoding="async"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-pc-muted">
                              No Img
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 max-w-md">
                          <a
                            href={`/blog/${post.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-white hover:text-pc-green transition-colors truncate block text-sm"
                          >
                            {post.title}
                          </a>
                          <div className="text-xs text-pc-muted/60 truncate mt-0.5">
                            /blog/{post.slug}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-white/5 border border-pc-border/60 text-white">
                        {post.category}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs">
                      {post.readTime || '5 min read'}
                    </td>

                    <td className="py-3.5 px-4 text-center font-mono text-xs text-white">
                      {post.views || 0}
                    </td>

                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(post.id, post.published)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase transition-all cursor-pointer ${
                          post.published
                            ? 'bg-pc-green/15 text-pc-green border border-pc-green/30 hover:bg-pc-green/25'
                            : 'bg-white/5 text-pc-muted border border-pc-border hover:bg-white/10'
                        }`}
                      >
                        {post.published ? 'Published' : 'Draft'}
                      </button>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(post)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-emerald-500/20 text-pc-muted hover:text-pc-green transition-all cursor-pointer"
                          title="Edit article"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                          </svg>
                        </button>

                        {/* View on Public Site Button */}
                        <a
                          href={`/blog/${post.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-pc-muted hover:text-white transition-all"
                          title="View on site"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                          </svg>
                        </a>

                        {/* Delete Button */}
                        {post.id && !post.id.startsWith('seed-') && (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(post.id, post.title)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-pc-muted hover:text-red-400 transition-all cursor-pointer"
                            title="Delete article"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {totalPages > 1 && (
              <div className="px-5 py-4 border-t border-pc-border/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-pc-muted">
                <span>
                  Showing {totalPosts === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, totalPosts)} of {totalPosts} {totalPosts === 1 ? 'article' : 'articles'}
                </span>
                <div className="flex items-center flex-wrap justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => fetchBlogs(page - 1)}
                    disabled={loading || page <= 1}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-pc-border transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-semibold"
                  >
                    Previous
                  </button>
                  {getPaginationItems(page, totalPages).map((item) =>
                    typeof item === 'string' ? (
                      <span key={item} className="px-1.5 text-pc-muted/60 select-none">
                        ...
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => fetchBlogs(item)}
                        disabled={loading || item === page}
                        aria-current={item === page ? 'page' : undefined}
                        className={`min-w-[32px] px-2.5 py-1.5 rounded-lg border font-bold transition-all cursor-pointer ${
                          item === page
                            ? 'bg-pc-green text-black border-pc-green'
                            : 'bg-white/5 hover:bg-white/10 text-white border-pc-border'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => fetchBlogs(page + 1)}
                    disabled={loading || page >= totalPages}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white border border-pc-border transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-semibold"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Article Modal */}
      {editingPost && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <div className="bg-[#0b1410] border border-pc-border rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-scale-in">
            {/* Modal Header */}
            <div className="p-5 border-b border-pc-border flex items-center justify-between bg-pc-card/50">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-pc-green/10 text-pc-green border border-pc-green/20">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
                  </svg>
                </span>
                <div>
                  <h3 className="text-base font-bold text-white">Edit Blog Article</h3>
                  <p className="text-xs text-pc-muted">/blog/{editingPost.slug}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-xl bg-pc-dark p-1 border border-pc-border">
                  <button
                    type="button"
                    onClick={() => setEditTab('edit')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      editTab === 'edit'
                        ? 'bg-pc-green text-black shadow-xs'
                        : 'text-pc-muted hover:text-white'
                    }`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditTab('preview')}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      editTab === 'preview'
                        ? 'bg-pc-green text-black shadow-xs'
                        : 'text-pc-muted hover:text-white'
                    }`}
                  >
                    Preview
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="p-2 rounded-xl text-pc-muted hover:text-white hover:bg-white/10 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveEdit} className="p-6 overflow-y-auto space-y-5 flex-1">
              {editTab === 'edit' ? (
                <>
                  {/* Title & Slug */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        Article Title
                      </label>
                      <input
                        type="text"
                        required
                        value={editingPost.title}
                        onChange={(e) => setEditingPost({ ...editingPost, title: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        URL Slug
                      </label>
                      <input
                        type="text"
                        required
                        value={editingPost.slug}
                        onChange={(e) => setEditingPost({ ...editingPost, slug: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm font-mono focus:outline-none focus:border-pc-green"
                      />
                    </div>
                  </div>

                  {/* Category, Read Time, Published */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        Category
                      </label>
                      <select
                        value={editingPost.category}
                        onChange={(e) => setEditingPost({ ...editingPost, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green"
                      >
                        <option value="Cannabis 101">Cannabis 101</option>
                        <option value="Strain Guides">Strain Guides</option>
                        <option value="Edibles &amp; Dosing">Edibles &amp; Dosing</option>
                        <option value="Delivery &amp; Lifestyle">Delivery &amp; Lifestyle</option>
                        <option value="Wellness">Wellness</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        Read Time
                      </label>
                      <input
                        type="text"
                        value={editingPost.readTime}
                        onChange={(e) => setEditingPost({ ...editingPost, readTime: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        Publication Status
                      </label>
                      <button
                        type="button"
                        onClick={() => setEditingPost({ ...editingPost, published: !editingPost.published })}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all border ${
                          editingPost.published
                            ? 'bg-pc-green/20 text-pc-green border-pc-green/40'
                            : 'bg-white/5 text-pc-muted border-pc-border'
                        }`}
                      >
                        {editingPost.published ? 'Published (Live)' : 'Draft (Hidden)'}
                      </button>
                    </div>
                  </div>

                  {/* Cover Image URL and AI Generator */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted">
                        Cover Image URL
                      </label>
                      <button
                        type="button"
                        onClick={handleGenerateCoverImage}
                        disabled={generatingImage || !editingPost.title.trim()}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-pc-green/15 text-pc-green border border-pc-green/30 hover:bg-pc-green/25 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        {generatingImage ? (
                          <>
                            <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            <span>Generating Cover...</span>
                          </>
                        ) : (
                          <>
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="m2.25 15.75 5.159-5.159a2.25 2.25 0 0 1 3.182 0l5.159 5.159m-1.5-1.5 1.409-1.409a2.25 2.25 0 0 1 3.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5H3.75A1.5 1.5 0 0 0 2.25 6v12a1.5 1.5 0 0 0 1.5 1.5Zm10.5-11.25h.008v.008h-.008V8.25Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
                            </svg>
                            <span>Generate AI Cover</span>
                          </>
                        )}
                      </button>
                    </div>
                    <input
                      type="url"
                      value={editingPost.coverImage}
                      onChange={(e) => setEditingPost({ ...editingPost, coverImage: e.target.value })}
                      placeholder="https://..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green"
                    />
                    {imageGenError && (
                      <p className="text-[11px] text-red-400 mt-1.5">
                        {imageGenError}
                      </p>
                    )}
                  </div>

                  {/* Excerpt */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                      Article Summary / Excerpt
                    </label>
                    <textarea
                      rows={2}
                      value={editingPost.excerpt}
                      onChange={(e) => setEditingPost({ ...editingPost, excerpt: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-pc-dark border border-pc-border text-white text-sm focus:outline-none focus:border-pc-green leading-relaxed"
                    />
                  </div>

                  {/* Markdown Content */}
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                      Markdown Body Content
                    </label>
                    <textarea
                      rows={14}
                      required
                      value={editingPost.content}
                      onChange={(e) => setEditingPost({ ...editingPost, content: e.target.value })}
                      className="w-full p-3.5 rounded-xl bg-pc-dark border border-pc-border text-white text-xs sm:text-sm font-mono focus:outline-none focus:border-pc-green leading-relaxed"
                    />
                  </div>

                  {/* SEO Metadata Accordion/Fields */}
                  <div className="pt-2 border-t border-pc-border/40 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        Custom SEO Title (Optional)
                      </label>
                      <input
                        type="text"
                        value={editingPost.seoTitle}
                        onChange={(e) => setEditingPost({ ...editingPost, seoTitle: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-pc-dark border border-pc-border text-white text-xs focus:outline-none focus:border-pc-green"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-pc-muted mb-1.5">
                        Custom Meta Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={editingPost.seoDescription}
                        onChange={(e) => setEditingPost({ ...editingPost, seoDescription: e.target.value })}
                        className="w-full px-3.5 py-2 rounded-xl bg-pc-dark border border-pc-border text-white text-xs focus:outline-none focus:border-pc-green"
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* Markdown Preview Tab */
                <div className="bg-white text-slate-900 p-6 sm:p-8 rounded-2xl overflow-y-auto border border-slate-200">
                  <div className="mb-4">
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-emerald-600 text-white">
                      {editingPost.category}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black mt-3 text-slate-900">
                      {editingPost.title}
                    </h1>
                    <p className="text-slate-600 text-sm mt-2 italic">
                      {editingPost.excerpt}
                    </p>
                  </div>

                  {editingPost.coverImage && (
                    <div className="h-60 rounded-xl overflow-hidden my-6 bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={editingPost.coverImage}
                        alt={editingPost.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="prose prose-slate max-w-none text-slate-800 text-sm leading-relaxed space-y-4">
                    <ReactMarkdown>{editingPost.content}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div className="pt-4 border-t border-pc-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingPost(null)}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/10 text-pc-muted hover:text-white transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold bg-pc-green hover:bg-[#1db326] text-black transition-all shadow-md shadow-pc-green/20 disabled:opacity-50 cursor-pointer flex items-center gap-2"
                >
                  {savingEdit ? (
                    <>
                      <svg className="w-4 h-4 animate-spin text-black" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                      </svg>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
