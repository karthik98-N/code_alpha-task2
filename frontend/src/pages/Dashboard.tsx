import { useState, useEffect, useRef } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Users, MessageSquare, HelpCircle, TrendingUp, Plus, Edit, Trash2, Search, Download, Upload, ArrowRight, HelpCircle as HelpIcon } from 'lucide-react';

const COLORS = ['#7c3aed', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

export default function Dashboard() {
  const [faqs, setFaqs] = useState<any[]>([]);
  const [pieData, setPieData] = useState<any[]>([]);
  const [barData, setBarData] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({
    total_queries: 0,
    unique_sessions: 0,
    unresolved_count: 0,
    satisfaction_rate: 100.0
  });
  const [unresolved, setUnresolved] = useState<any[]>([]);

  // Search & filter states for FAQ database table
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('All');

  // Modal & form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [selectedFaq, setSelectedFaq] = useState<any>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('General');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete confirmation states
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch FAQ list
  const fetchFaqs = () => {
    fetch('http://localhost:8000/faq')
      .then(res => {
        if (!res.ok) throw new Error('Network error');
        return res.json();
      })
      .then(data => setFaqs(data))
      .catch(err => console.error('Failed to load FAQs:', err));
  };

  // Fetch telemetry/analytics
  const fetchAnalytics = async () => {
    try {
      const summaryRes = await fetch('http://localhost:8000/analytics/summary');
      if (summaryRes.ok) setSummary(await summaryRes.json());

      const catsRes = await fetch('http://localhost:8000/analytics/categories');
      if (catsRes.ok) setPieData(await catsRes.json());

      const actRes = await fetch('http://localhost:8000/analytics/activity');
      if (actRes.ok) setBarData(await actRes.json());

      const unRes = await fetch('http://localhost:8000/analytics/unresolved');
      if (unRes.ok) setUnresolved(await unRes.json());
    } catch (err) {
      console.error('Failed to load analytics telemetry:', err);
    }
  };

  useEffect(() => {
    fetchFaqs();
    fetchAnalytics();
  }, []);

  const openAddModal = () => {
    setModalMode('add');
    setSelectedFaq(null);
    setQuestion('');
    setAnswer('');
    setCategory('General');
    setIsModalOpen(true);
  };

  const openEditModal = (faq: any) => {
    setModalMode('edit');
    setSelectedFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setCategory(faq.category || 'General');
    setIsModalOpen(true);
  };

  // Pre-fills form with query that triggered fallback
  const handleResolveUnresolved = (unresolvedMsg: string) => {
    setModalMode('add');
    setSelectedFaq(null);
    setQuestion(unresolvedMsg);
    setAnswer('');
    setCategory('General');
    setIsModalOpen(true);
  };

  const openDeleteConfirm = (id: string) => {
    setDeleteTargetId(id);
    setIsDeleteConfirmOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim() || !answer.trim()) return;

    setIsSubmitting(true);
    try {
      if (modalMode === 'add') {
        const response = await fetch('http://localhost:8000/faq', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, answer, category })
        });
        if (response.ok) {
          fetchFaqs();
          fetchAnalytics();
          setIsModalOpen(false);
        }
      } else if (modalMode === 'edit' && selectedFaq) {
        const response = await fetch(`http://localhost:8000/faq/${selectedFaq.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question, answer, category })
        });
        if (response.ok) {
          fetchFaqs();
          fetchAnalytics();
          setIsModalOpen(false);
        }
      }
    } catch (err) {
      console.error("Error saving FAQ:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(`http://localhost:8000/faq/${deleteTargetId}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        fetchFaqs();
        fetchAnalytics();
        setIsDeleteConfirmOpen(false);
      }
    } catch (err) {
      console.error("Error deleting FAQ:", err);
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  // Export Knowledge Base as JSON
  const handleExportBackup = () => {
    const dataStr = JSON.stringify(faqs, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataUri);
    downloadAnchor.setAttribute('download', `smartfaq_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Import JSON Backup handler
  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const faqsData = JSON.parse(event.target?.result as string);
        if (!Array.isArray(faqsData)) {
          alert('Backup file must contain a JSON array of FAQs.');
          return;
        }

        const response = await fetch('http://localhost:8000/faq/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(faqsData)
        });

        if (response.ok) {
          const resData = await response.json();
          alert(resData.message || 'Import completed successfully!');
          fetchFaqs();
          fetchAnalytics();
        } else {
          alert('Failed to import backup FAQs.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
        console.error(err);
      }
    };
    reader.readAsText(file);
    // Reset file input target
    e.target.value = '';
  };

  // Filter FAQs list based on search and category inputs
  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          faq.answer.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'All' || faq.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // Extract unique categories for dropdown filters
  const categoriesList = ['All', ...Array.from(new Set(faqs.map(f => f.category)))];

  return (
    <div className="p-8 h-full overflow-y-auto">
      <div className="max-w-6xl mx-auto space-y-8 animate-fade-in">
        
        {/* Header containing backup buttons */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-800 dark:text-slate-100">Analytics Dashboard</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm font-medium">Real-time database statistics and knowledge base management.</p>
          </div>
          <div className="flex gap-2">
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleImportBackup} 
              accept=".json" 
              className="hidden" 
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card-light/40 hover:bg-slate-50 dark:hover:bg-dark-card text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm cursor-pointer"
              title="Import FAQ backup file"
            >
              <Upload className="w-3.5 h-3.5" /> Import JSON
            </button>
            <button
              onClick={handleExportBackup}
              disabled={faqs.length === 0}
              className="flex items-center gap-2 px-3.5 py-2 border border-slate-200 dark:border-dark-border bg-white dark:bg-dark-card-light/40 hover:bg-slate-50 dark:hover:bg-dark-card text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold transition-all shadow-sm disabled:opacity-40 cursor-pointer"
              title="Export all FAQs to JSON"
            >
              <Download className="w-3.5 h-3.5" /> Export FAQs
            </button>
          </div>
        </div>

        {/* Dynamic Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard icon={<MessageSquare />} label="Total Queries" value={summary.total_queries} trend="Active Logs" />
          <MetricCard icon={<Users />} label="Unique Sessions" value={summary.unique_sessions} trend="Connected" />
          <MetricCard icon={<HelpCircle />} label="Unresolved Rate" value={summary.unresolved_count} trend="Fallback Triggers" negative={summary.unresolved_count > 0} />
          <MetricCard icon={<TrendingUp />} label="CSAT Satisfaction" value={`${summary.satisfaction_rate}%`} trend="Positive Feedback" />
        </div>

        {/* Dynamic Telemetry Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Query categories breakdown */}
          <div className="bg-white/50 dark:bg-dark-card/65 p-6 rounded-2xl border border-slate-200/50 dark:border-dark-border/60 shadow-sm backdrop-blur-md flex flex-col">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">Matched Categories</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6 font-medium">FAQ query matches broken down by categories.</p>
            <div className="h-64 flex-1">
              {pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  No categorical queries recorded yet.
                </div>
              )}
            </div>
          </div>

          {/* Weekly query activity charts */}
          <div className="bg-white/50 dark:bg-dark-card/65 p-6 rounded-2xl border border-slate-200/50 dark:border-dark-border/60 shadow-sm backdrop-blur-md flex flex-col">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-1">Weekly Activity Volume</h3>
            <p className="text-xs text-slate-400 dark:text-slate-500 mb-6 font-medium">Daily query submission volume over the last 7 days.</p>
            <div className="h-64 flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" className="dark:stroke-dark-border/30" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11, fontWeight: 500}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 11, fontWeight: 500}} />
                  <Tooltip 
                    cursor={{fill: 'rgba(99, 102, 241, 0.05)'}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Bar dataKey="queries" fill="#7c3aed" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Double-section grid: Unresolved feed & Table CRUD */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Feed of queries bot failed to answer */}
          <div className="lg:col-span-1 bg-white/50 dark:bg-dark-card/65 border border-slate-200/50 dark:border-dark-border/60 shadow-sm rounded-2xl p-5 backdrop-blur-md space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <HelpIcon className="w-4 h-4 text-amber-500" /> Unresolved Feed
              </h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 font-medium">Recent queries that triggered fallback response.</p>
            </div>
            
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {unresolved.map((unr) => (
                <div 
                  key={unr.id} 
                  className="p-3 bg-white dark:bg-dark-card-light/40 border border-slate-200/60 dark:border-dark-border/40 rounded-xl flex flex-col gap-2 hover:border-amber-500/40 transition-colors"
                >
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 italic leading-snug">
                    "{unr.user_message}"
                  </p>
                  <div className="flex justify-between items-center pt-1 border-t border-slate-100 dark:border-dark-border/20">
                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-semibold uppercase">
                      Score: {(unr.confidence * 100).toFixed(0)}%
                    </span>
                    <button
                      onClick={() => handleResolveUnresolved(unr.user_message)}
                      className="text-[10px] text-primary-500 dark:text-primary-400 hover:underline font-bold flex items-center gap-0.5 cursor-pointer"
                    >
                      Resolve <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
              {unresolved.length === 0 && (
                <div className="p-8 text-center bg-slate-50/50 dark:bg-dark-card-light/20 border border-dashed border-slate-200 dark:border-dark-border/30 rounded-xl text-xs text-slate-400 font-medium">
                  Zero unresolved fallbacks registered. Beautiful!
                </div>
              )}
            </div>
          </div>

          {/* Core FAQ CRUD panel */}
          <div className="lg:col-span-2 bg-white/50 dark:bg-dark-card/65 border border-slate-200/50 dark:border-dark-border/60 shadow-sm rounded-2xl overflow-hidden backdrop-blur-md">
            {/* Header controls */}
            <div className="p-5 border-b border-slate-200/50 dark:border-dark-border/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Knowledge Base</h3>
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 font-medium">Configure rules and responses for semantic matching.</p>
              </div>
              <button 
                onClick={openAddModal}
                className="bg-gradient-to-r from-primary-500 to-indigo-600 hover:from-primary-600 hover:to-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-extrabold transition-all shadow-md shadow-primary-500/10 flex items-center gap-2 cursor-pointer whitespace-nowrap self-stretch sm:self-auto justify-center"
              >
                <Plus className="w-4 h-4" /> Add FAQ
              </button>
            </div>

            {/* Table Search Filters */}
            <div className="px-5 py-3 border-b border-slate-100 dark:border-dark-border/30 bg-slate-50/30 dark:bg-dark-card-light/10 flex flex-col sm:flex-row gap-3">
              {/* Text Search Input */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search questions or answers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white dark:bg-dark-card-light/40 border border-slate-200 dark:border-dark-border/50 rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all text-slate-800 dark:text-slate-200"
                />
              </div>
              {/* Category Filter selector */}
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="bg-white dark:bg-dark-card-light/40 border border-slate-200 dark:border-dark-border/50 text-slate-600 dark:text-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 max-w-sm cursor-pointer shadow-sm transition-all"
              >
                {categoriesList.map(cat => (
                  <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
                ))}
              </select>
            </div>

            {/* FAQs List Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-dark-card-light/40 text-slate-400 dark:text-slate-500 text-[10px] tracking-wider uppercase font-extrabold border-b border-slate-100 dark:border-dark-border/20">
                    <th className="p-4">Question</th>
                    <th className="p-4">Category</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/40 dark:divide-dark-border/30">
                  {filteredFaqs.map((faq) => (
                    <tr key={faq.id} className="hover:bg-slate-50/50 dark:hover:bg-dark-card-light/20 transition-colors">
                      <td className="p-4 text-slate-800 dark:text-slate-200 max-w-xs truncate text-xs font-semibold">{faq.question}</td>
                      <td className="p-4">
                        <span className="bg-primary-50 dark:bg-primary-950/20 text-primary-600 dark:text-primary-400 border border-primary-100/30 dark:border-primary-950/40 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold">
                          {faq.category}
                        </span>
                      </td>
                      <td className="p-4 flex justify-end gap-1.5">
                        <button 
                          onClick={() => openEditModal(faq)}
                          className="p-1.5 text-slate-400 hover:text-blue-500 transition-colors rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/30 cursor-pointer"
                          title="Edit FAQ"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button 
                          onClick={() => openDeleteConfirm(faq.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                          title="Delete FAQ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredFaqs.length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-slate-400 text-xs font-medium">
                        No FAQs matched filters in database.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>

      {/* Add / Edit FAQ Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white/95 dark:bg-dark-card/95 w-full max-w-lg rounded-3xl border border-slate-200/80 dark:border-dark-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh] backdrop-blur-md">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-200/80 dark:border-dark-border flex justify-between items-center bg-slate-50/50 dark:bg-dark-card-light/20">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                {modalMode === 'add' ? 'Add New FAQ' : 'Edit FAQ'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors text-xl font-bold p-1 cursor-pointer"
              >
                &times;
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSave} className="p-6 flex-1 overflow-y-auto space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                  Question
                </label>
                <input
                  type="text"
                  required
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g. Do you ship internationally?"
                  className="w-full bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-dark-border text-slate-900 dark:text-slate-100 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500 transition-all text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                  Category
                </label>
                <input
                  type="text"
                  required
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="e.g. Refunds, Shipping, general info..."
                  className="w-full bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-dark-border text-slate-900 dark:text-slate-100 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500 transition-all text-xs font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wide">
                  Answer (Markdown Supported)
                </label>
                <textarea
                  required
                  rows={5}
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Provide details. You can use markdown (e.g. **bold**, - lists, [links](url))."
                  className="w-full bg-slate-50/50 dark:bg-slate-900 border border-slate-200 dark:border-dark-border text-slate-900 dark:text-slate-100 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-primary-500/25 focus:border-primary-500 transition-all resize-none text-xs font-semibold leading-relaxed"
                />
              </div>

              {/* Action buttons */}
              <div className="pt-4 border-t border-slate-200/80 dark:border-dark-border flex justify-end gap-3 sticky bottom-0 bg-white/50 dark:bg-dark-card/50 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-dark-card-light transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 bg-gradient-to-r from-primary-500 to-indigo-600 hover:from-primary-600 hover:to-indigo-700 text-white rounded-xl text-xs font-extrabold transition-all shadow-md shadow-primary-500/10 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Saving...' : 'Save FAQ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white/95 dark:bg-dark-card/95 w-full max-w-md rounded-3xl border border-slate-200/80 dark:border-dark-border shadow-2xl p-6 space-y-4 backdrop-blur-md">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Confirm Deletion</h3>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed font-semibold">
              Are you sure you want to delete this FAQ? It will be removed from vector matches immediately. This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsDeleteConfirmOpen(false);
                  setDeleteTargetId(null);
                }}
                className="px-4 py-2 border border-slate-200 dark:border-dark-border text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-dark-card-light transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ icon, label, value, trend, negative }: any) {
  return (
    <div className="bg-white/50 dark:bg-dark-card/65 p-6 rounded-2xl border border-slate-200/50 dark:border-dark-border/60 shadow-sm flex flex-col gap-4 backdrop-blur-md">
      <div className="flex justify-between items-start">
        <div className="p-2.5 bg-gradient-to-tr from-primary-500 to-indigo-600 text-white rounded-xl shadow-sm">
          {icon}
        </div>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${negative ? 'bg-red-50 text-red-600 dark:bg-red-950/20 dark:text-red-400 border border-red-100/30' : 'bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400 border border-green-100/30'}`}>
          {trend}
        </span>
      </div>
      <div>
        <h4 className="text-2xl font-black text-slate-800 dark:text-slate-100">{value}</h4>
        <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 mt-1 uppercase tracking-wide">{label}</p>
      </div>
    </div>
  );
}
