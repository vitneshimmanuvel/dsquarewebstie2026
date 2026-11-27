import React, { useState, useEffect } from 'react';
import { useAuth, API_BASE } from '../AuthContext';
import { 
  Globe, Save, Upload, RefreshCw, CheckCircle2, AlertCircle, 
  Loader2, Image as ImageIcon, Layers, Compass, Smartphone, 
  Video, ClipboardCheck, Clock, ExternalLink, Sparkles 
} from 'lucide-react';

interface AdvantageItem {
  id: string;
  title: string;
  tag: string;
  desc: string;
  img: string;
  fallbackImg?: string;
  iconName: string;
  features: string[];
}

const DEFAULT_ADVANTAGES: AdvantageItem[] = [
  {
    id: 'soil-test',
    title: 'Soil Test',
    tag: 'Foundation Safety',
    desc: 'Geotechnical core soil tests and bearing capacity audits before footing design. Guarantees zero foundation subsidence and crack-free structures.',
    img: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=600&q=80',
    fallbackImg: 'https://images.unsplash.com/photo-1590069261209-f8e9b8642343?auto=format&fit=crop&w=600&q=80',
    iconName: 'Layers',
    features: ['SBC Lab Report', 'Soil Strata Mapping', 'Engineered Footings']
  },
  {
    id: 'digital-marking',
    title: 'Digital Marking',
    tag: 'Millimeter Precision',
    desc: 'Laser-guided total station digital marking on site. Ensures exact boundary alignment, square room angles, and 100% adherence to architectural CAD drawings.',
    img: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80',
    fallbackImg: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80',
    iconName: 'Compass',
    features: ['Total Station Alignment', 'Vastu Coordinate Marking', 'CAD-to-Ground Mapping']
  },
  {
    id: 'mobile-app',
    title: 'Dedicated Mobile Application',
    tag: 'Real-Time Access',
    desc: 'Our proprietary D Square Infrazone mobile app keeps you connected 24/7. View material dispatches, workforce attendance, payment milestones, and live photo feeds.',
    img: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?auto=format&fit=crop&w=600&q=80',
    fallbackImg: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?auto=format&fit=crop&w=600&q=80',
    iconName: 'Smartphone',
    features: ['Live Site Feeds', 'Invoice Approval', 'Milestone Tracking']
  },
  {
    id: 'cctv-surveillance',
    title: '24/7 CCTV Surveillance',
    tag: 'Site Security',
    desc: 'High-definition live camera feeds installed on every construction site. Monitor ongoing RCC casting, material unloading, and night-shift security in real-time.',
    img: 'https://images.unsplash.com/photo-1557597774-9d273605dfa9?auto=format&fit=crop&w=600&q=80',
    fallbackImg: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=600&q=80',
    iconName: 'Video',
    features: ['Live Streaming', 'Theft Prevention', 'Safety Protocol Monitoring']
  },
  {
    id: 'daily-reports',
    title: 'Daily Reports',
    tag: 'Complete Transparency',
    desc: 'Automated daily progress reports delivered directly to your portal. Details artisan attendance, cement bags consumed, steel curing status, and weather conditions.',
    img: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=600&q=80',
    fallbackImg: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=600&q=80',
    iconName: 'ClipboardCheck',
    features: ['Worker Headcount', 'Material Inflow Logs', 'Civil Engineer Sign-off']
  },
  {
    id: 'timeline-progress',
    title: 'Work Progress Based on Timeline',
    tag: 'Zero Delays',
    desc: 'Strict Gantt-chart scheduled construction milestones. Every phase—from foundation and roof casting to tile finishing—is delivered according to agreed deadlines.',
    img: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=80',
    fallbackImg: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=600&q=80',
    iconName: 'Clock',
    features: ['Milestone Deadlines', 'Stage-Wise Verification', 'On-Time Handover']
  }
];

const ICON_MAP: Record<string, any> = {
  Layers,
  Compass,
  Smartphone,
  Video,
  ClipboardCheck,
  Clock
};

export const WebsiteManager: React.FC = () => {
  const { token } = useAuth();
  const [items, setItems] = useState<AdvantageItem[]>(DEFAULT_ADVANTAGES);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load content from server
  useEffect(() => {
    const fetchContent = async () => {
      try {
        const res = await fetch(`${API_BASE}/content/advantages`);
        const json = await res.json();
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setItems(json.data);
        } else {
          // Check local storage backup
          const local = localStorage.getItem('dsquare_custom_advantages');
          if (local) {
            setItems(JSON.parse(local));
          }
        }
      } catch (err) {
        const local = localStorage.getItem('dsquare_custom_advantages');
        if (local) {
          setItems(JSON.parse(local));
        }
      } finally {
        setIsLoading(false);
      }
    };
    fetchContent();
  }, []);

  const handleFieldChange = (idx: number, field: keyof AdvantageItem, value: any) => {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [field]: value };
    setItems(updated);
  };

  const handleFeaturesChange = (idx: number, commaSeparated: string) => {
    const featureArray = commaSeparated.split(',').map(s => s.trim()).filter(Boolean);
    handleFieldChange(idx, 'features', featureArray);
  };

  // Upload image to Cloudinary
  const handleImageUpload = async (idx: number, file: File) => {
    setUploadingIdx(idx);
    setStatusMsg(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch(`${API_BASE}/content/upload-image`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const json = await res.json();
      if (json.success && json.data?.url) {
        handleFieldChange(idx, 'img', json.data.url);
        setStatusMsg({ type: 'success', text: `Uploaded image for "${items[idx].title}" to Cloudinary!` });
      } else {
        setStatusMsg({ type: 'error', text: json.message || 'Cloudinary upload failed. You can paste the direct image URL instead.' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: 'Upload failed. Check Cloudinary settings in server/.env or paste URL.' });
    } finally {
      setUploadingIdx(null);
    }
  };

  // Save changes to backend and localStorage
  const handleSaveAll = async () => {
    setIsSaving(true);
    setStatusMsg(null);

    // Save to local storage immediately
    localStorage.setItem('dsquare_custom_advantages', JSON.stringify(items));

    try {
      const res = await fetch(`${API_BASE}/content/advantages`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ items })
      });

      const json = await res.json();
      if (json.success) {
        setStatusMsg({ type: 'success', text: 'All website content & Cloudinary image changes saved live!' });
      } else {
        setStatusMsg({ type: 'success', text: 'Changes saved locally! (Server: ' + (json.message || 'Saved') + ')' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'success', text: 'Changes saved locally to your browser cache!' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (window.confirm('Reset all advantages to initial company defaults?')) {
      setItems(DEFAULT_ADVANTAGES);
      localStorage.removeItem('dsquare_custom_advantages');
      setStatusMsg({ type: 'success', text: 'Reset to default advantages. Click Save to publish.' });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-primary animate-spin mb-3" />
        <p className="text-slate-500 text-sm font-medium">Loading website content editor...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-16">
      {/* Header Bar */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Globe size={13} />
            Website CMS & Content Manager
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-brand-900 tracking-tight">
            Home Page Advantages Editor
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm font-medium mt-1">
            Edit text content, update tags, and upload or paste Cloudinary images for the 6 core advantages.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center gap-2 transition-all"
          >
            <RefreshCw size={14} /> Reset
          </button>

          <button
            type="button"
            onClick={handleSaveAll}
            disabled={isSaving}
            className="bg-brand-primary hover:bg-brand-800 text-white font-extrabold px-6 py-2.5 rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-brand-primary/20 transition-all disabled:opacity-75"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            <span>Save Live Changes</span>
          </button>
        </div>
      </div>

      {/* Status Banner */}
      {statusMsg && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 text-xs font-bold border animate-scale-up ${
          statusMsg.type === 'success' 
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200' 
            : 'bg-red-50 text-red-800 border-red-200'
        }`}>
          {statusMsg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Cloudinary Integration Notice */}
      <div className="bg-gradient-to-r from-brand-900 to-brand-950 text-white p-5 rounded-2xl border border-brand-800 text-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <p className="font-extrabold flex items-center gap-2 text-white">
            <Sparkles size={14} className="text-brand-accent animate-pulse" />
            Cloudinary Asset Upload Active
          </p>
          <p className="text-slate-300 text-[11px] mt-0.5">
            Images uploaded here are automatically stored in your Cloudinary environment (Cloud: <strong>doenryzyl</strong>) with automatic CDN optimization.
          </p>
        </div>
        <a 
          href="#/" 
          target="_blank" 
          rel="noreferrer"
          className="text-white bg-white/10 hover:bg-white/20 border border-white/20 px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 shrink-0 transition-all text-xs"
        >
          <span>Preview Home Page</span>
          <ExternalLink size={12} />
        </a>
      </div>

      {/* Advantages Cards Grid */}
      <div className="grid lg:grid-cols-2 gap-8">
        {items.map((item, idx) => {
          const Icon = ICON_MAP[item.iconName] || Layers;
          const isUploading = uploadingIdx === idx;

          return (
            <div 
              key={item.id || idx}
              className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div className="p-6 space-y-5">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-brand-primary text-white rounded-xl shadow-sm">
                      <Icon size={20} />
                    </div>
                    <div>
                      <span className="text-[10px] font-black uppercase text-brand-accent tracking-wider">
                        Advantage #{idx + 1}
                      </span>
                      <h3 className="text-base font-extrabold text-brand-900">{item.title}</h3>
                    </div>
                  </div>
                  <span className="text-xs bg-slate-100 text-slate-700 font-bold px-3 py-1 rounded-full">
                    {item.tag}
                  </span>
                </div>

                {/* Title and Tag Input */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Advantage Title
                    </label>
                    <input 
                      type="text"
                      value={item.title}
                      onChange={e => handleFieldChange(idx, 'title', e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                      Subtitle / Tag Badge
                    </label>
                    <input 
                      type="text"
                      value={item.tag}
                      onChange={e => handleFieldChange(idx, 'tag', e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Description Text
                  </label>
                  <textarea 
                    rows={3}
                    value={item.desc}
                    onChange={e => handleFieldChange(idx, 'desc', e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:border-brand-primary resize-none leading-relaxed"
                  />
                </div>

                {/* Features (Comma-separated) */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                    Highlights / Bullets (Comma Separated)
                  </label>
                  <input 
                    type="text"
                    value={item.features.join(', ')}
                    onChange={e => handleFeaturesChange(idx, e.target.value)}
                    placeholder="Feature 1, Feature 2, Feature 3"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-brand-primary"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {item.features.map((f, fIdx) => (
                      <span key={fIdx} className="bg-slate-100 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        ✓ {f}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Image Configuration & Cloudinary Upload */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <label className="block text-[11px] font-bold text-slate-600 uppercase">
                    Card Image (Cloudinary or Direct URL)
                  </label>

                  <div className="flex gap-2">
                    <input 
                      type="text"
                      value={item.img}
                      onChange={e => handleFieldChange(idx, 'img', e.target.value)}
                      placeholder="https://res.cloudinary.com/..."
                      className="flex-1 p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-700 outline-none focus:border-brand-primary"
                    />

                    {/* Hidden file input for Cloudinary upload */}
                    <input 
                      type="file"
                      id={`file-upload-${idx}`}
                      accept="image/*"
                      className="hidden"
                      onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(idx, file);
                      }}
                    />

                    <label
                      htmlFor={`file-upload-${idx}`}
                      className="cursor-pointer bg-brand-primary/10 hover:bg-brand-primary hover:text-white text-brand-primary px-3 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0"
                    >
                      {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                      <span>{isUploading ? 'Uploading...' : 'Upload Image'}</span>
                    </label>
                  </div>

                  {/* Image Live Preview */}
                  <div className="relative h-36 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img 
                      src={item.img} 
                      alt={item.title}
                      onError={e => {
                        if (item.fallbackImg) (e.target as HTMLImageElement).src = item.fallbackImg;
                      }}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[10px] px-2 py-0.5 rounded font-mono">
                      Live Preview
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Sticky Action Bar */}
      <div className="sticky bottom-6 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xl flex items-center justify-between">
        <p className="text-xs text-slate-500 font-medium">
          Make sure to click <strong>Save Live Changes</strong> to publish your updates to the home page.
        </p>
        <button
          type="button"
          onClick={handleSaveAll}
          disabled={isSaving}
          className="bg-brand-accent hover:bg-red-700 text-white font-extrabold px-6 py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-brand-accent/30 transition-all"
        >
          {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          <span>Publish All Changes</span>
        </button>
      </div>
    </div>
  );
};

export default WebsiteManager;
