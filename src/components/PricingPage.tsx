import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check, ArrowRight, ArrowLeft, X, Database, Zap, Globe, Shield, Sparkles, Info
} from 'lucide-react';
import { Footer } from './Footer';
import { PrivacyNotice } from './PrivacyNotice';
import { usePageTitle } from '../hooks/usePageTitle';

interface Feature {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  details: string[];
}

interface Bundle {
  id: 'bundle-1' | 'bundle-2' | 'bundle-3';
  name: string;
  price: number;
  maxFeatures: 1 | 2 | 3;
  description: string;
  popular?: boolean;
}

interface UsageTier {
  id: 'base' | 'tier-1' | 'tier-2' | 'tier-3';
  name: string;
  credits: number; // additional credits for tiers; for base this is the included amount
  price: number;   // monthly price for add-on tiers; 0 for base
}

const BASELINE_CREDITS = 5000; // included with any bundle

const FEATURES: Feature[] = [
  {
    id: 'bulk-checker',
    name: 'Bulk Checker',
    description: 'Upload CSV or paste postcodes to validate at scale.',
    icon: Database,
    details: [
      'CSV upload & results export',
      'Tag by funding area',
      'Up to 30k postcodes per batch',
      'Progress tracking & error report',
    ],
  },
  {
    id: 'crm-integration',
    name: 'CRM Integration',
    description: 'Auto-check eligibility on new or updated leads.',
    icon: Zap,
    details: [
      'REST API + webhooks',
      'Works with HubSpot, Salesforce, Dynamics, Monday',
      'Make/Zapier friendly',
      'Instant area tagging',
    ],
  },
  {
    id: 'website-widget',
    name: 'Website Widget',
    description: 'Embed a self-checker that routes qualified leads.',
    icon: Globe,
    details: [
      'Copy-paste embed',
      'Mobile-first & brandable',
      'Eligibility + area surfaced',
      'Sends to your CRM',
    ],
  },
];

const BUNDLES: Bundle[] = [
  {
    id: 'bundle-1',
    name: 'Bundle 1',
    price: 50,
    maxFeatures: 1,
    description: 'Pick a single feature to start.',
  },
  {
    id: 'bundle-2',
    name: 'Bundle 2',
    price: 90,
    maxFeatures: 2,
    description: 'Mix any two features.',
    popular: true,
  },
  {
    id: 'bundle-3',
    name: 'Bundle 3',
    price: 120,
    maxFeatures: 3,
    description: 'All three features, best value.',
  },
];

const USAGE_TIERS: UsageTier[] = [
  { id: 'base',   name: 'Included',     credits: BASELINE_CREDITS, price: 0 },
  { id: 'tier-1', name: '+5k credits',  credits: 5000,             price: 20 },
  { id: 'tier-2', name: '+10k credits', credits: 10000,            price: 35 },
  { id: 'tier-3', name: '+20k credits', credits: 20000,            price: 60 },
];

export function PricingPage() {
  usePageTitle('Pricing – Postcode Eligibility Checker');

  const [showPrivacyNotice, setShowPrivacyNotice] = useState(false);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [selectedBundle, setSelectedBundle] = useState<Bundle | null>(null);
  const [selectedFeatures, setSelectedFeatures] = useState<string[]>([]);
  const [selectedUsageTier, setSelectedUsageTier] = useState<UsageTier['id']>('base');

  const selectedUsage = useMemo(
    () => USAGE_TIERS.find(t => t.id === selectedUsageTier) ?? USAGE_TIERS[0],
    [selectedUsageTier]
  );

  const totalCredits = useMemo(() => {
    // baseline always included; add extra only if not base
    const extra = selectedUsage.id === 'base' ? 0 : selectedUsage.credits;
    return BASELINE_CREDITS + extra;
  }, [selectedUsage]);

  const totalPrice = useMemo(() => {
    if (!selectedBundle) return 0;
    const addOn = selectedUsage.price ?? 0;
    return selectedBundle.price + addOn;
  }, [selectedBundle, selectedUsage]);

  const canProceedFromStep1 =
    selectedBundle?.maxFeatures === 3 ||
    (!!selectedBundle && selectedFeatures.length === selectedBundle.maxFeatures);

  const remainingToPick =
    selectedBundle ? selectedBundle.maxFeatures - selectedFeatures.length : 0;

  // Handlers
  const openBundle = (bundle: Bundle) => {
    setSelectedBundle(bundle);
    setSelectedUsageTier('base');

    if (bundle.maxFeatures === 3) {
      setSelectedFeatures(FEATURES.map(f => f.id));
    } else {
      setSelectedFeatures([]);
    }

    setCurrentStep(1);
    setShowModal(true);
  };

  const toggleFeature = (id: string) => {
    if (!selectedBundle || selectedBundle.maxFeatures === 3) return;
    setSelectedFeatures(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length < selectedBundle.maxFeatures) return [...prev, id];
      return prev; // ignore if full
    });
  };

  const closeModal = () => {
    setShowModal(false);
    setCurrentStep(1);
    setSelectedBundle(null);
    setSelectedFeatures([]);
    setSelectedUsageTier('base');
  };

  const next = () => setCurrentStep(s => (s < 3 ? ((s + 1) as 2 | 3) : s));
  const back = () => (currentStep === 1 ? closeModal() : setCurrentStep(s => ((s - 1) as 1 | 2)));

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col">
      {/* Top bar */}
      <header className="bg-white/80 backdrop-blur border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/ASF Favicon (2).svg" alt="ASF Logo" className="w-9 h-9" />
            <div>
              <h1 className="text-lg font-semibold text-neutral-900">Postcode Eligibility Checker</h1>
              <p className="text-xs text-neutral-500">Modular pricing with shared usage</p>
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900"
          >
            <ArrowLeft size={16} />
            Back
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 pt-10 pb-16">
          {/* Title */}
          <div className="text-center mb-10">
            <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide uppercase text-green-800 bg-green-50 border border-green-200 rounded-full px-3 py-1">
              <Shield size={14} />
              Transparent pricing
            </span>
            <h2 className="mt-4 text-4xl font-bold tracking-tight text-neutral-900">
              Choose your features. Add usage later.
            </h2>
            <p className="mt-3 text-lg text-neutral-600">
              Each feature is <span className="font-semibold">£50/month</span>. Bundle and save.
              Every subscription includes <span className="font-semibold">{BASELINE_CREDITS.toLocaleString()} credits/month</span>.
            </p>
          </div>

          {/* Feature explainer tiles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
            {FEATURES.map((f) => (
              <article
                key={f.id}
                className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl bg-neutral-100 text-neutral-700 flex items-center justify-center mb-4">
                  <f.icon size={24} />
                </div>
                <h3 className="text-lg font-semibold text-neutral-900">{f.name}</h3>
                <p className="mt-1 text-sm text-neutral-600">{f.description}</p>
                <ul className="mt-4 space-y-2">
                  {f.details.map((d, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-700">
                      <Check size={16} className="text-emerald-600 mt-0.5" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* Pricing cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BUNDLES.map((b) => (
              <div
                key={b.id}
                className={[
                  'group relative bg-white border rounded-2xl p-6 shadow-sm hover:shadow-md transition-all',
                  b.popular ? 'border-[#00703c] ring-1 ring-green-200' : 'border-neutral-200',
                ].join(' ')}
                role="button"
                tabIndex={0}
                onClick={() => openBundle(b)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && openBundle(b)}
                aria-label={`Select ${b.name}`}
              >
                {b.popular && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 text-xs font-semibold bg-[#00703c] text-white px-3 py-1 rounded-full shadow-sm">
                    Most picked
                  </span>
                )}
                <div className="mb-3">
                  <h4 className="text-xl font-semibold text-neutral-900">{b.name}</h4>
                  <p className="text-sm text-neutral-600">{b.description}</p>
                </div>
                <div className="flex items-baseline gap-2 mb-4">
                  <span className="text-4xl font-bold text-neutral-900">£{b.price}</span>
                  <span className="text-neutral-500">/month</span>
                </div>
                <div className="mb-5">
                  <div className="inline-flex items-center gap-2 text-sm text-neutral-700">
                    <Sparkles size={16} className="text-amber-500" />
                    {b.maxFeatures === 3 ? 'All 3 features' : `Pick ${b.maxFeatures} feature${b.maxFeatures > 1 ? 's' : ''}`}
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm text-neutral-700">
                    <Info size={16} className="text-[#00703c]" />
                    Includes {BASELINE_CREDITS.toLocaleString()} credits/month
                  </div>
                </div>
                <ul className="space-y-2 text-sm text-neutral-700 mb-6">
                  <li className="flex items-start gap-2">
                    <Check size={16} className="text-emerald-600 mt-0.5" />
                    Feature picker on next step
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="text-emerald-600 mt-0.5" />
                    Optional credit top-ups
                  </li>
                  <li className="flex items-start gap-2">
                    <Check size={16} className="text-emerald-600 mt-0.5" />
                    Email support included
                  </li>
                </ul>
                <div className="flex">
                  <span className="inline-flex items-center justify-center w-full rounded-lg px-4 py-2.5 text-white bg-neutral-900 group-hover:bg-neutral-800 transition-colors">
                    Select {b.name}
                    <ArrowRight size={16} className="ml-2" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Modal */}
      {showModal && selectedBundle && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={closeModal}
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-4xl h-[90vh] mt-[5vh] bg-white rounded-2xl shadow-xl overflow-hidden">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <div>
                <p className="text-xs uppercase tracking-wide text-green-800 font-semibold">Configure</p>
                <h3 className="text-lg font-semibold text-neutral-900">
                  {selectedBundle.name} · £{selectedBundle.price}/month
                </h3>
              </div>
              <button
                onClick={closeModal}
                className="p-2 rounded-md hover:bg-neutral-100"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Stepper */}
            <div className="px-6 py-3 border-b bg-neutral-50">
              <ol className="flex items-center gap-4 text-sm">
                <li className={`flex items-center gap-2 ${currentStep >= 1 ? 'text-neutral-900' : 'text-neutral-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${currentStep >= 1 ? 'bg-neutral-900 text-white' : 'bg-neutral-200'}`}>1</span>
                  Features
                </li>
                <span className="h-px flex-1 bg-neutral-200" />
                <li className={`flex items-center gap-2 ${currentStep >= 2 ? 'text-neutral-900' : 'text-neutral-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${currentStep >= 2 ? 'bg-neutral-900 text-white' : 'bg-neutral-200'}`}>2</span>
                  Usage
                </li>
                <span className="h-px flex-1 bg-neutral-200" />
                <li className={`flex items-center gap-2 ${currentStep >= 3 ? 'text-neutral-900' : 'text-neutral-400'}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${currentStep >= 3 ? 'bg-neutral-900 text-white' : 'bg-neutral-200'}`}>3</span>
                  Summary
                </li>
              </ol>
            </div>

            {/* Body */}
            <div className="grid grid-cols-1 lg:grid-cols-3 h-[calc(90vh-152px)]">
              {/* Left: step content */}
              <div className="lg:col-span-2 overflow-y-auto px-6 py-6">
                {/* Step 1: Features */}
                {currentStep === 1 && (
                  <>
                    <div className="mb-4">
                      <h4 className="text-base font-semibold text-neutral-900">Choose your features</h4>
                      <p className="text-sm text-neutral-600">
                        {selectedBundle.maxFeatures === 3
                          ? 'All features are included in this bundle.'
                          : `Pick ${selectedBundle.maxFeatures}. ${remainingToPick > 0 ? `(${remainingToPick} left)` : 'You can change later.'}`}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                      {FEATURES.map(f => {
                        const selected = selectedFeatures.includes(f.id);
                        const disabled = selectedBundle.maxFeatures === 3
                          || (!selected && selectedFeatures.length >= selectedBundle.maxFeatures);

                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => toggleFeature(f.id)}
                            disabled={disabled}
                            className={[
                              'text-left border rounded-xl p-4 transition-all',
                              selected ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 hover:border-neutral-300',
                              disabled && !selected ? 'opacity-50 cursor-not-allowed' : '',
                            ].join(' ')}
                            aria-pressed={selected}
                          >
                            <div className="flex items-start gap-4">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selected ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-700'}`}>
                                <f.icon size={20} />
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-neutral-900">{f.name}</span>
                                  {selected && <Check size={16} className="text-emerald-600" />}
                                </div>
                                <p className="text-sm text-neutral-600 mt-1">{f.description}</p>
                                <ul className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {f.details.slice(0, 4).map((d, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-700">
                                      <Check size={16} className="text-emerald-600 mt-0.5" />
                                      {d}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {selectedBundle.maxFeatures !== 3 && (
                      <p className="mt-4 text-sm text-neutral-500">
                        Tip: you can deselect to change your choices any time before confirming.
                      </p>
                    )}
                  </>
                )}

                {/* Step 2: Usage */}
                {currentStep === 2 && (
                  <>
                    <div className="mb-4">
                      <h4 className="text-base font-semibold text-neutral-900">Choose usage (credits)</h4>
                      <p className="text-sm text-neutral-600">
                        Every bundle includes <span className="font-medium">{BASELINE_CREDITS.toLocaleString()} credits/month</span>. Add more if you need it.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {USAGE_TIERS.map(t => {
                        const selected = selectedUsageTier === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSelectedUsageTier(t.id)}
                            className={[
                              'text-left border rounded-xl p-4 transition-all',
                              selected ? 'border-neutral-900 bg-neutral-50' : 'border-neutral-200 hover:border-neutral-300',
                            ].join(' ')}
                            aria-pressed={selected}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-neutral-900">{t.name}</span>
                              {selected && <Check size={18} className="text-emerald-600" />}
                            </div>
                            <p className="text-sm text-neutral-600 mt-1">
                              {t.id === 'base' ? `${BASELINE_CREDITS.toLocaleString()} credits included` : `+${t.credits.toLocaleString()} credits`}
                            </p>
                            <p className="text-sm font-medium text-neutral-900 mt-2">
                              {t.price === 0 ? 'Included' : `+£${t.price}/month`}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                {/* Step 3: Summary */}
                {currentStep === 3 && (
                  <>
                    <div className="mb-4">
                      <h4 className="text-base font-semibold text-neutral-900">Review & confirm</h4>
                      <p className="text-sm text-neutral-600">This is a mock UI — no payment is taken here.</p>
                    </div>
                    <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-neutral-900">{selectedBundle.name}</span>
                        <span className="font-semibold text-neutral-900">£{selectedBundle.price}/month</span>
                      </div>
                      <div className="border-t border-neutral-200 pt-3">
                        <span className="block text-sm font-medium text-neutral-900 mb-1">Features</span>
                        <ul className="space-y-1">
                          {selectedFeatures.map(fid => {
                            const f = FEATURES.find(x => x.id === fid);
                            return f ? (
                              <li key={fid} className="flex items-center gap-2 text-sm text-neutral-700">
                                <Check size={16} className="text-emerald-600" /> {f.name}
                              </li>
                            ) : null;
                          })}
                        </ul>
                      </div>
                      <div className="border-t border-neutral-200 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-neutral-700">Credits / month</span>
                          <span className="text-sm font-medium text-neutral-900">
                            {totalCredits.toLocaleString()}
                          </span>
                        </div>
                        {selectedUsage.price > 0 && (
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-neutral-700">Additional credits</span>
                            <span className="text-sm font-medium text-neutral-900">+£{selectedUsage.price}/month</span>
                          </div>
                        )}
                      </div>
                      <div className="border-t border-neutral-200 pt-3 flex items-center justify-between">
                        <span className="text-base font-semibold text-neutral-900">Total</span>
                        <span className="text-base font-semibold text-neutral-900">£{totalPrice}/month</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        alert(
                          [
                            `Bundle: ${selectedBundle.name}`,
                            `Features: ${selectedFeatures.map(id => FEATURES.find(f => f.id === id)?.name).join(', ')}`,
                            `Credits/month: ${totalCredits.toLocaleString()}`,
                            `Total: £${totalPrice}/month`,
                            '',
                            'This confirms the selection (mock).'
                          ].join('\n')
                        );
                        closeModal();
                      }}
                      className="mt-6 inline-flex items-center justify-center w-full rounded-lg px-4 py-3 bg-neutral-900 text-white hover:bg-neutral-800"
                    >
                      Confirm selection
                    </button>
                  </>
                )}
              </div>

              {/* Right: sticky summary */}
              <aside className="hidden lg:block border-l bg-neutral-50/60">
                <div className="sticky top-0 h-full p-6">
                  <h5 className="text-sm font-semibold text-neutral-900 mb-2">Live summary</h5>
                  <p className="text-xs text-neutral-600 mb-4">
                    Your bundle, features, and usage update as you go.
                  </p>
                  <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-neutral-700">Bundle</span>
                      <span className="text-sm font-medium text-neutral-900">{selectedBundle.name}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-neutral-700">Price</span>
                      <span className="text-sm font-medium text-neutral-900">£{selectedBundle.price}/mo</span>
                    </div>
                    <div className="pt-2 border-t border-neutral-200">
                      <span className="text-sm font-medium text-neutral-900">Features</span>
                      <ul className="mt-2 space-y-1">
                        {selectedFeatures.length ? (
                          selectedFeatures.map(fid => {
                            const f = FEATURES.find(x => x.id === fid);
                            return f ? (
                              <li key={fid} className="flex items-center gap-2 text-sm text-neutral-700">
                                <Check size={14} className="text-emerald-600" /> {f.name}
                              </li>
                            ) : null;
                          })
                        ) : (
                          <li className="text-sm text-neutral-500">None selected yet</li>
                        )}
                      </ul>
                    </div>
                    <div className="pt-2 border-t border-neutral-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-neutral-700">Credits / month</span>
                        <span className="text-sm font-medium text-neutral-900">{totalCredits.toLocaleString()}</span>
                      </div>
                      {selectedUsage.price > 0 && (
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-neutral-700">Add-on</span>
                          <span className="text-sm font-medium text-neutral-900">+£{selectedUsage.price}</span>
                        </div>
                      )}
                    </div>
                    <div className="pt-2 border-t border-neutral-200 flex items-center justify-between">
                      <span className="text-sm font-semibold text-neutral-900">Total</span>
                      <span className="text-sm font-semibold text-neutral-900">£{totalPrice}/mo</span>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="mt-6 flex items-center justify-between gap-3">
                    <button
                      onClick={back}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
                    >
                      {currentStep === 1 ? <X size={16} /> : <ArrowLeft size={16} />}
                      {currentStep === 1 ? 'Cancel' : 'Previous'}
                    </button>

                    {currentStep < 3 && (
                      <button
                        onClick={next}
                        disabled={currentStep === 1 && !canProceedFromStep1}
                        className={[
                          'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white',
                          currentStep === 1 && !canProceedFromStep1
                            ? 'bg-neutral-300 cursor-not-allowed'
                            : 'bg-neutral-900 hover:bg-neutral-800'
                        ].join(' ')}
                        aria-disabled={currentStep === 1 && !canProceedFromStep1}
                      >
                        Next
                        <ArrowRight size={16} />
                      </button>
                    )}
                  </div>

                  {currentStep === 1 && !canProceedFromStep1 && selectedBundle?.maxFeatures !== 3 && (
                    <p className="mt-3 text-xs text-neutral-500">
                      Pick {remainingToPick} more feature{remainingToPick > 1 ? 's' : ''} to continue.
                    </p>
                  )}
                </div>
              </aside>
            </div>
          </div>
        </div>
      )}

      <Footer onPrivacyClick={() => setShowPrivacyNotice(true)} />
      {showPrivacyNotice && <PrivacyNotice onClose={() => setShowPrivacyNotice(false)} />}
    </div>
  );
}
