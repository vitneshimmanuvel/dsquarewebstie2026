import React, { useState, useMemo } from 'react';
import { API_BASE } from '../AuthContext';
import { MATERIAL_SPECS, MaterialOptionGroup } from '../constants';
import { 
  Calculator, Check, ArrowRight, Shield, Sparkles, Building2, 
  Home, Hammer, Layers, CheckCircle2, Phone, Mail, MapPin, 
  Download, Printer, RefreshCw, Send, ChevronRight, Info,
  Lock, Unlock, MessageSquare, Share2, Loader2, RotateCcw
} from 'lucide-react';

const CATEGORY_TABS = [
  'All Materials',
  'Structural & Masonry',
  'Electrical & Plumbing',
  'Finishes & Sanitary',
  'Doors & Windows'
] as const;

export const GetQuotePage: React.FC = () => {
  // Project Scope State
  const [projectType, setProjectType] = useState<'villa' | 'apartment' | 'commercial' | 'renovation'>('villa');
  const [area, setArea] = useState<number>(1800);
  const [floors, setFloors] = useState<string>('G+1 (Ground + 1 Floor)');
  const [packageGrade, setPackageGrade] = useState<'standard' | 'premium' | 'luxury'>('premium');

  // Material Selections State: mapping categoryId -> selected option
  const [selectedMaterials, setSelectedMaterials] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    MATERIAL_SPECS.forEach(item => {
      initial[item.id] = item.defaultOption;
    });
    return initial;
  });

  // UI state
  const [activeTab, setActiveTab] = useState<typeof CATEGORY_TABS[number]>('All Materials');
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [showInquiryModal, setShowInquiryModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<boolean>(false);
  const [quoteReference, setQuoteReference] = useState<string>('');

  // Inquiry form fields
  const [clientName, setClientName] = useState<string>('');
  const [clientPhone, setClientPhone] = useState<string>('');
  const [clientEmail, setClientEmail] = useState<string>('');
  const [clientLocation, setClientLocation] = useState<string>('Erode');
  const [notes, setNotes] = useState<string>('');

  // Pricing constants (Per Sq. Ft.)
  const rateBase = useMemo(() => {
    const matrix = {
      villa: { standard: 1950, premium: 2450, luxury: 3450 },
      commercial: { standard: 2150, premium: 2850, luxury: 4100 },
      apartment: { standard: 1750, premium: 2250, luxury: 3100 },
      renovation: { standard: 850, premium: 1250, luxury: 1950 }
    };
    return matrix[projectType][packageGrade];
  }, [projectType, packageGrade]);

  // Adjust cost slightly based on high-end material selections
  const materialAddonPerSqft = useMemo(() => {
    let addon = 0;
    if (selectedMaterials.cement === 'Ultratech' || selectedMaterials.cement === 'Ramco') addon += 15;
    if (selectedMaterials.sand === 'Double washed(VSI) M-Sand & P-Sand') addon += 20;
    if (selectedMaterials.tmtRebars === 'Tata') addon += 35;
    if (selectedMaterials.bricks === 'porotherm block' || selectedMaterials.bricks === '1st class chamber brick') addon += 25;
    if (selectedMaterials.maindoor === 'Teak') addon += 40;
    if (selectedMaterials.windows === 'Upvc' || selectedMaterials.windows === 'Teak') addon += 30;
    if (['Kohler', 'Toto', 'Grohe'].includes(selectedMaterials.sanitaryware)) addon += 50;
    return addon;
  }, [selectedMaterials]);

  const effectiveRate = rateBase + materialAddonPerSqft;
  const estimatedTotalCost = area * effectiveRate;
  const estimatedTimelineWeeks = Math.ceil(area / 140) + (projectType === 'renovation' ? 3 : 7);

  // Grouped breakdown
  const costBreakdown = useMemo(() => {
    return {
      civilStructure: Math.round(estimatedTotalCost * 0.48),
      doorsAndWindows: Math.round(estimatedTotalCost * 0.14),
      finishesAndTiles: Math.round(estimatedTotalCost * 0.16),
      electricalPlumbing: Math.round(estimatedTotalCost * 0.14),
      supervisionAndQuality: Math.round(estimatedTotalCost * 0.08)
    };
  }, [estimatedTotalCost]);

  const handleSelectMaterial = (categoryId: string, option: string) => {
    setSelectedMaterials(prev => ({
      ...prev,
      [categoryId]: option
    }));
  };

  const handleResetDefaults = () => {
    const initial: Record<string, string> = {};
    MATERIAL_SPECS.forEach(item => {
      initial[item.id] = item.defaultOption;
    });
    setSelectedMaterials(initial);
  };

  const filteredMaterials = useMemo(() => {
    if (activeTab === 'All Materials') return MATERIAL_SPECS;
    return MATERIAL_SPECS.filter(m => m.category === activeTab);
  }, [activeTab]);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientPhone) return;
    setIsSubmitting(true);

    const generatedRef = `DSQ-EST-${Date.now().toString().slice(-6)}`;
    setQuoteReference(generatedRef);

    // Format selected materials for CRM inquiry note
    const formattedSpecs = MATERIAL_SPECS.map(
      spec => `${spec.name}: ${selectedMaterials[spec.id] || spec.defaultOption}`
    ).join(' | ');

    const payload = {
      name: clientName,
      phone: clientPhone,
      email: clientEmail || `${clientPhone.replace(/\D/g, '') || Date.now()}@inquiry.dsquare`,
      interest: `${projectType.toUpperCase()} - ${area} sq.ft (${floors})`,
      budget: estimatedTotalCost,
      message: `[QUOTE ENQUIRY ${generatedRef}] Built-Up Area: ${area} Sq.Ft | Type: ${projectType} | Floors: ${floors} | Estimated Cost: ₹${estimatedTotalCost.toLocaleString('en-IN')} (₹${effectiveRate}/sq.ft) | Location: ${clientLocation} | Client Notes: ${notes || 'None'} || CUSTOM MATERIALS SELECTED: ${formattedSpecs}`
    };

    try {
      const res = await fetch(`${API_BASE}/leads/public`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
      await res.json();
    } catch (err) {
      // Proceed gracefully even if network is offline
    } finally {
      setIsSubmitting(false);
      setIsUnlocked(true);
      setSubmissionSuccess(true);
    }
  };

  const handleWhatsAppShare = () => {
    const specsList = MATERIAL_SPECS.map(
      spec => `• *${spec.name}:* ${selectedMaterials[spec.id] || spec.defaultOption}`
    ).slice(0, 9).join('\n');

    const msg = `*D SQUARE INFRAZONE - TURN-KEY QUOTATION*
📋 *Quotation Ref:* ${quoteReference || `DSQ-EST-${Date.now().toString().slice(-6)}`}
👤 *Client Name:* ${clientName || 'Valued Client'}
📱 *Phone:* ${clientPhone || 'Direct'}
📍 *Site Location:* ${clientLocation}

🏠 *PROJECT SPECIFICATIONS:*
• *Category:* ${projectType.toUpperCase()}
• *Built-Up Area:* ${area.toLocaleString()} Sq. Ft.
• *Structure:* ${floors}
• *Quality Package:* ${packageGrade.toUpperCase()}
• *Estimated Timeline:* ~${estimatedTimelineWeeks} Weeks

💰 *TURN-KEY COST ESTIMATE:*
• *Total Estimated Cost:* ₹${estimatedTotalCost.toLocaleString('en-IN')}
• *Rate per Sq. Ft.:* ₹${effectiveRate.toLocaleString('en-IN')} / sq.ft
(Includes RCC casting, branded materials, supervision & turn-key labor)

🏗️ *SELECTED BRANDED MATERIALS:*
${specsList}
...and more 15 customized specifications.

🏢 *D Square Infrazone*
Creating Dreams With Beams
📞 Contact: +91 94433 66789
🌐 Website: https://dsquareinfrazone.in`;

    const encoded = encodeURIComponent(msg);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  return (
    <div className="pt-8 pb-36 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 animate-fade-in">
      {/* Header Banner */}
      <div className="text-center max-w-3xl mx-auto mb-12">
        <div className="inline-flex items-center gap-2 bg-brand-primary/10 border border-brand-primary/20 text-brand-primary px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider mb-4">
          <Sparkles size={14} className="text-brand-accent animate-pulse" />
          Turn-Key Customizer
        </div>
        <h1 className="text-4xl md:text-5xl font-black text-brand-900 tracking-tight leading-tight">
          Instant Construction <br />
          <span className="text-gradient bg-clip-text text-transparent bg-gradient-to-r from-brand-accent to-red-600">
            Material & Cost Quote
          </span>
        </h1>
        <p className="text-slate-600 mt-4 text-base sm:text-lg font-medium">
          Select your verified structural materials, branded fittings, and built-up area to get a clear, transparent turn-key quotation instantly.
        </p>
      </div>

      {/* Main Form Container */}
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="space-y-8">
          
          {/* Section 1: Project Parameters */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl">
                  <Building2 size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-brand-900">1. Project Specifications</h2>
                  <p className="text-xs text-slate-500 font-medium">Define structure type, built-up area & floor plan</p>
                </div>
              </div>
              <span className="text-xs font-bold bg-brand-primary/10 text-brand-primary px-3 py-1 rounded-full">
                Step 1 of 2
              </span>
            </div>

            {/* Project Type Buttons */}
            <div>
              <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2.5">
                Construction Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { id: 'villa', label: 'Residential Villa', icon: Home },
                  { id: 'apartment', label: 'Apartment Building', icon: Building2 },
                  { id: 'commercial', label: 'Commercial Complex', icon: Layers },
                  { id: 'renovation', label: 'Renovation & Extension', icon: Hammer }
                ].map(item => {
                  const Icon = item.icon;
                  const isSelected = projectType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setProjectType(item.id as any)}
                      className={`p-3.5 rounded-2xl text-left border-2 transition-all flex flex-col justify-between h-24 ${
                        isSelected
                          ? 'border-brand-primary bg-brand-primary/5 text-brand-primary shadow-sm'
                          : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon size={20} className={isSelected ? 'text-brand-accent' : 'text-slate-400'} />
                      <span className="font-bold text-xs leading-tight">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Built-Up Area Range & Manual Input */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  Total Built-Up Area
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="300"
                    max="20000"
                    value={area}
                    onChange={e => setArea(Math.max(100, parseInt(e.target.value) || 0))}
                    className="w-24 text-right font-black text-brand-primary bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-sm outline-none focus:border-brand-primary"
                  />
                  <span className="text-xs font-bold text-slate-500">Sq. Ft.</span>
                </div>
              </div>

              <input
                type="range"
                min="500"
                max="8000"
                step="50"
                value={area}
                onChange={e => setArea(parseInt(e.target.value))}
                className="w-full h-2.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-brand-accent"
              />

              <div className="flex flex-wrap gap-2 pt-3">
                {[1000, 1500, 2000, 2500, 3500, 5000].map(val => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setArea(val)}
                    className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all ${
                      area === val
                        ? 'bg-brand-primary text-white border-brand-primary'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {val.toLocaleString()} sq.ft
                  </button>
                ))}
              </div>
            </div>

            {/* Floor Count & Finish Grade */}
            <div className="grid sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Number of Floors
                </label>
                <select
                  value={floors}
                  onChange={e => setFloors(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-brand-primary"
                >
                  <option value="Ground Floor (G)">Ground Floor Only (G)</option>
                  <option value="G+1 (Ground + 1 Floor)">Duplex Villa (G+1 Floor)</option>
                  <option value="G+2 (Ground + 2 Floors)">G+2 Floors</option>
                  <option value="G+3 (Ground + 3 Floors)">G+3 Floors</option>
                  <option value="Stilt + 4 Floors">Stilt + 4 Floors</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  Finishing Package Grade
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['standard', 'premium', 'luxury'] as const).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setPackageGrade(g)}
                      className={`py-2.5 rounded-xl text-xs font-extrabold uppercase transition-all ${
                        packageGrade === g
                          ? 'bg-brand-primary text-white shadow-md'
                          : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Material Brand Selection */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-accent/10 text-brand-accent rounded-xl">
                  <Shield size={22} />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-brand-900">2. Select Your Materials & Brands</h2>
                  <p className="text-xs text-slate-500 font-medium">15 structural, sanitary, door & electrical categories</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="text-xs font-bold text-slate-500 hover:text-brand-primary flex items-center gap-1.5 self-start sm:self-center"
              >
                <RefreshCw size={14} /> Reset Defaults
              </button>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              {CATEGORY_TABS.map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                    activeTab === tab
                      ? 'bg-brand-primary text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Material Items List */}
            <div className="space-y-6">
              {filteredMaterials.map((item) => {
                const currentVal = selectedMaterials[item.id] || item.defaultOption;
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:border-brand-primary/40 transition-colors space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">{item.icon}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-extrabold text-brand-900 text-sm">{item.name}</h3>
                            <span className="text-[10px] bg-slate-200/80 text-slate-700 font-bold px-2 py-0.5 rounded-md">
                              {item.category}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 font-medium">{item.description}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-xs font-black text-brand-accent bg-brand-accent/10 px-2.5 py-1 rounded-lg">
                          Selected: {currentVal}
                        </span>
                      </div>
                    </div>

                    {/* Brand / Material Option Chips */}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {item.options.map(opt => {
                        const isChosen = currentVal === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleSelectMaterial(item.id, opt)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
                              isChosen
                                ? 'bg-brand-primary text-white border-brand-primary shadow-sm scale-105'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {isChosen && <Check size={12} strokeWidth={3} />}
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>

                    {item.tip && (
                      <p className="text-[11px] text-slate-400 font-medium flex items-center gap-1 pt-1 italic">
                        <Info size={12} className="shrink-0 text-brand-primary" /> {item.tip}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

          {/* Trust Guarantees Banner */}
          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-start gap-3 shadow-sm">
              <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl shrink-0">
                <Shield size={20} className="text-brand-accent" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs text-brand-900 uppercase tracking-wider">No Hidden Extras</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">The price quoted is the price executed. Zero surprise costs.</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-start gap-3 shadow-sm">
              <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl shrink-0">
                <CheckCircle2 size={20} className="text-brand-primary" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs text-brand-900 uppercase tracking-wider">Brand Validation</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">Inspect manufacturer barcodes and delivery receipts in your portal.</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 flex items-start gap-3 shadow-sm">
              <div className="p-2.5 bg-brand-primary/10 text-brand-primary rounded-xl shrink-0">
                <Layers size={20} className="text-brand-primary" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs text-brand-900 uppercase tracking-wider">Stage-Wise Payments</h4>
                <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">Pay stage by stage only after civil engineers verify casting milestones.</p>
              </div>
            </div>
          </div>

          {/* In-Page Action Card */}
          <div className="bg-gradient-to-r from-brand-900 via-brand-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-2xl border border-brand-800">
            <div className="space-y-1.5 text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 text-brand-accent text-xs font-extrabold uppercase tracking-wider">
                <Sparkles size={14} /> Turn-Key Estimation Ready
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                Get Your Customized Turn-Key Quote
              </h3>
              <p className="text-xs text-slate-300">
                Configured for <strong className="text-white capitalize">{projectType}</strong> • <strong>{area.toLocaleString()} Sq. Ft.</strong> • <strong>{floors}</strong> • <strong>{packageGrade.toUpperCase()} Quality</strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInquiryModal(true)}
              className="w-full sm:w-auto shrink-0 bg-brand-accent hover:bg-red-700 text-white font-black py-4 px-8 rounded-2xl shadow-xl shadow-brand-accent/40 transition-all flex items-center justify-center gap-2.5 text-sm uppercase tracking-wider hover:-translate-y-0.5 active:translate-y-0"
            >
              <Calculator size={18} /> Get Instant Quote <ArrowRight size={18} />
            </button>
          </div>
        </div>

      {/* Floating Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-brand-900/95 backdrop-blur-md border-t border-brand-800 text-white shadow-2xl px-4 py-3 sm:py-3.5">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="hidden sm:flex p-2.5 bg-brand-primary/30 text-brand-primary rounded-xl shrink-0">
              <Building2 size={20} className="text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-white text-xs sm:text-sm capitalize truncate">
                  {projectType} Project
                </span>
                <span className="text-[10px] bg-brand-accent/30 text-red-200 font-bold px-2 py-0.5 rounded-full uppercase shrink-0">
                  {packageGrade}
                </span>
              </div>
              <p className="text-[11px] text-slate-300 truncate">
                {area.toLocaleString()} Sq. Ft. • {floors} • 15 custom materials
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowInquiryModal(true)}
            className="shrink-0 bg-brand-accent hover:bg-red-700 text-white font-black px-5 sm:px-7 py-3 rounded-xl shadow-lg shadow-brand-accent/40 transition-all flex items-center gap-2 text-xs sm:text-sm uppercase tracking-wider hover:-translate-y-0.5 active:translate-y-0"
          >
            <Calculator size={16} />
            <span>Get Quote</span>
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Inquiry & Quotation Reveal Modal Popup */}
      {showInquiryModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 sm:p-8 animate-scale-up border border-slate-100 max-h-[92vh] overflow-y-auto">
            {!submissionSuccess ? (
              <form onSubmit={handleLeadSubmit} className="space-y-4">
                <div className="flex justify-between items-start border-b border-slate-100 pb-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-brand-accent text-xs font-extrabold uppercase tracking-wider mb-1">
                      <Sparkles size={14} /> Instant Turn-Key Quotation
                    </div>
                    <h3 className="text-2xl font-black text-brand-900">Unlock Your Quote</h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Fill in your details below to instantly view your calculated quotation, cost breakdown & download voucher.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInquiryModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg text-lg font-bold"
                  >
                    ✕
                  </button>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs flex justify-between items-center">
                  <div>
                    <p className="font-extrabold text-brand-900 capitalize">{projectType} Project ({area.toLocaleString()} Sq.Ft)</p>
                    <p className="text-slate-500 font-medium">{floors} • {packageGrade.toUpperCase()} Quality</p>
                  </div>
                  <span className="bg-brand-primary/10 text-brand-primary font-bold px-2.5 py-1 rounded-lg text-[11px]">
                    15 Materials Selected
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    placeholder="e.g. Er. Karthik Sundaram"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Mobile Number *</label>
                    <input
                      type="tel"
                      required
                      value={clientPhone}
                      onChange={e => setClientPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Email Address</label>
                    <input
                      type="email"
                      value={clientEmail}
                      onChange={e => setClientEmail(e.target.value)}
                      placeholder="karthik@example.com"
                      className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Site Location / City</label>
                  <input
                    type="text"
                    value={clientLocation}
                    onChange={e => setClientLocation(e.target.value)}
                    placeholder="e.g. Solar, Erode"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold outline-none focus:border-brand-primary"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowInquiryModal(false)}
                    className="w-1/3 py-3 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 text-xs uppercase"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-2/3 bg-brand-accent hover:bg-red-700 text-white font-extrabold py-3.5 rounded-xl transition-all shadow-lg shadow-brand-accent/30 flex items-center justify-center gap-2 text-xs uppercase tracking-wider disabled:opacity-75"
                  >
                    {isSubmitting ? (
                      <><Loader2 size={16} className="animate-spin" /> Calculating Estimate...</>
                    ) : (
                      <><Calculator size={16} /> View Instant Quotation <ArrowRight size={16} /></>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 text-center">
                  🔒 Instant reveal • Free site audit & quotation included
                </p>
              </form>
            ) : (
              <div className="space-y-5 animate-scale-up">
                <div className="flex justify-between items-start border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 size={20} />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-brand-900">Official Turn-Key Estimate</h3>
                      <p className="text-xs text-slate-500">Prepared for <strong className="text-slate-800">{clientName}</strong> ({clientPhone})</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowInquiryModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg text-lg font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* Main Cost Display Box */}
                <div className="bg-gradient-to-br from-brand-900 to-brand-950 text-white p-5 rounded-2xl shadow-xl text-center space-y-1">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                    Total Estimated Construction Cost
                  </span>
                  <div className="text-3xl sm:text-4xl font-black text-white tracking-tight py-1">
                    ₹{estimatedTotalCost.toLocaleString('en-IN')}
                  </div>
                  <div className="flex items-center justify-center gap-2 text-xs font-bold text-brand-accent">
                    <span>≈ ₹{effectiveRate.toLocaleString('en-IN')} / Sq. Ft.</span>
                    <span>•</span>
                    <span className="text-slate-300">~{estimatedTimelineWeeks} Weeks Timeline</span>
                  </div>
                  <p className="text-[10px] text-slate-400 pt-1">
                    (Includes RCC casting, branded materials, supervision & turn-key labor)
                  </p>
                  {quoteReference && (
                    <div className="inline-block bg-white/10 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded text-slate-300 mt-2">
                      Ref: {quoteReference}
                    </div>
                  )}
                </div>

                {/* Itemized Cost Breakdown */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/80 space-y-2 text-xs">
                  <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px] block">
                    Itemized Cost Distribution:
                  </span>
                  <div className="space-y-1.5 text-slate-600 font-medium">
                    <div className="flex justify-between">
                      <span>Civil & Foundation (Cement, Sand, Rebars):</span>
                      <strong className="text-brand-900">₹{(costBreakdown.civilStructure / 100000).toFixed(2)} Lakhs</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Tiles, Sanitaryware & Bathrooms:</span>
                      <strong className="text-brand-900">₹{(costBreakdown.finishesAndTiles / 100000).toFixed(2)} Lakhs</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Doors, Windows & Fabrication:</span>
                      <strong className="text-brand-900">₹{(costBreakdown.doorsAndWindows / 100000).toFixed(2)} Lakhs</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Electrical Wiring & Plumbing Conduits:</span>
                      <strong className="text-brand-900">₹{(costBreakdown.electricalPlumbing / 100000).toFixed(2)} Lakhs</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Site Supervision & Quality Assurance:</span>
                      <strong className="text-brand-900">₹{(costBreakdown.supervisionAndQuality / 100000).toFixed(2)} Lakhs</strong>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                    Selected Specs: Cement: <strong>{selectedMaterials.cement}</strong> • Steel: <strong>{selectedMaterials.tmtRebars}</strong> • Sand: <strong>{selectedMaterials.sand}</strong> • Tiles: <strong>{selectedMaterials.tiles}</strong> • Main Door: <strong>{selectedMaterials.maindoor}</strong>
                  </div>
                </div>

                {/* Action Buttons: WhatsApp Share + Download/Print */}
                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleWhatsAppShare}
                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider hover:-translate-y-0.5 active:translate-y-0"
                  >
                    <MessageSquare size={17} /> Share Quote on WhatsApp
                  </button>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="flex-1 py-3 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 text-xs flex items-center justify-center gap-2"
                    >
                      <Printer size={16} /> Download / Print PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowInquiryModal(false);
                        setSubmissionSuccess(false);
                      }}
                      className="flex-1 bg-brand-primary text-white font-bold py-3 px-4 rounded-xl hover:bg-brand-900 text-xs"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dedicated Printable Quotation Voucher (Visible only on window.print()) */}
      <div className="hidden print:block fixed inset-0 bg-white text-slate-900 p-8 z-[9999] text-xs font-sans">
        {/* Print Header */}
        <div className="border-b-2 border-brand-primary pb-4 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 border-2 border-red-600 rounded flex items-center justify-center font-black text-red-600 text-lg leading-none">
                D²
              </div>
              <div>
                <h1 className="text-xl font-black text-brand-900 leading-none">D SQUARE INFRAZONE</h1>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Turn-Key Civil Engineers & Builders</p>
              </div>
            </div>
            <p className="text-[10px] text-slate-600">Solar, Erode, Tamil Nadu | +91 94433 66789 | dsquareinfrazone.in</p>
          </div>
          <div className="text-right">
            <span className="inline-block bg-slate-900 text-white font-mono font-bold text-xs px-2.5 py-1 rounded">
              {quoteReference || 'DSQ-ESTIMATE-PRINT'}
            </span>
            <p className="text-[10px] text-slate-500 mt-1">Date: {new Date().toLocaleDateString('en-IN')}</p>
          </div>
        </div>

        {/* Client & Project Specs */}
        <div className="grid grid-cols-2 gap-4 py-4 border-b border-slate-200">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Client Information</p>
            <p className="font-extrabold text-sm text-slate-900">{clientName || 'Valued Client'}</p>
            <p className="text-slate-600">Phone: {clientPhone || 'N/A'}</p>
            <p className="text-slate-600">Email: {clientEmail || 'N/A'}</p>
            <p className="text-slate-600">Site Location: {clientLocation || 'Erode'}</p>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Project Specification</p>
            <p className="font-extrabold text-sm text-slate-900 capitalize">{projectType} Construction</p>
            <p className="text-slate-600">Built-Up Area: <strong>{area.toLocaleString()} Sq. Ft.</strong></p>
            <p className="text-slate-600">Structure Height: <strong>{floors}</strong></p>
            <p className="text-slate-600">Package Grade: <strong className="uppercase">{packageGrade}</strong> (~{estimatedTimelineWeeks} Weeks)</p>
          </div>
        </div>

        {/* Material Selections Matrix */}
        <div className="py-4 border-b border-slate-200">
          <h2 className="font-black text-xs text-slate-900 uppercase tracking-wider mb-2">
            Selected Structural & Finishing Materials (15 Key Specifications)
          </h2>
          <div className="grid grid-cols-3 gap-2 text-[10px]">
            {MATERIAL_SPECS.map(item => (
              <div key={item.id} className="p-1.5 bg-slate-50 rounded border border-slate-200">
                <span className="font-bold text-slate-500 block">{item.name}:</span>
                <span className="font-extrabold text-slate-900">{selectedMaterials[item.id] || item.defaultOption}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pricing & Cost Breakdown */}
        <div className="py-4 border-b-2 border-slate-300">
          <h2 className="font-black text-xs text-slate-900 uppercase tracking-wider mb-2">Turn-Key Cost Summary</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 text-[10px]">
                <th className="py-1">Component</th>
                <th className="py-1 text-right">Approximate Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-1">Civil & Foundation (Cement, M-Sand, Blue Metals, Rebars)</td>
                <td className="py-1 text-right font-bold">₹{costBreakdown.civilStructure.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td className="py-1">Tiles, Sanitaryware & Bathrooms</td>
                <td className="py-1 text-right font-bold">₹{costBreakdown.finishesAndTiles.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td className="py-1">Doors, Windows & Square Rod Fabrication</td>
                <td className="py-1 text-right font-bold">₹{costBreakdown.doorsAndWindows.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td className="py-1">Electrical Wiring, Switches & Plumbing Conduits</td>
                <td className="py-1 text-right font-bold">₹{costBreakdown.electricalPlumbing.toLocaleString('en-IN')}</td>
              </tr>
              <tr>
                <td className="py-1">Engineering Supervision, Quality Audits & Site CCTV</td>
                <td className="py-1 text-right font-bold">₹{costBreakdown.supervisionAndQuality.toLocaleString('en-IN')}</td>
              </tr>
              <tr className="border-t-2 border-slate-900 text-sm font-black text-slate-900">
                <td className="py-2">TOTAL ESTIMATED TURN-KEY COST</td>
                <td className="py-2 text-right text-brand-primary">
                  ₹{estimatedTotalCost.toLocaleString('en-IN')}
                  <span className="block text-[10px] text-slate-500 font-normal">
                    (₹{effectiveRate.toLocaleString('en-IN')} / Sq. Ft.)
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Turnkey Assurance Footer */}
        <div className="pt-4 flex justify-between items-end text-[10px] text-slate-500">
          <div>
            <p className="font-bold text-slate-700">D Square Quality Guarantees:</p>
            <p>• Geotechnical SBC Core Soil Test • Total Station Digital Marking</p>
            <p>• 24/7 CCTV Site Monitoring • Dedicated Client Mobile App Tracking</p>
          </div>
          <div className="text-right">
            <div className="h-10 border-b border-slate-400 w-40 ml-auto mb-1"></div>
            <p className="font-bold text-slate-800">Authorized Civil Engineer Sign-off</p>
            <p className="text-[9px]">D Square Infrazone Turnkey Assurance</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GetQuotePage;
