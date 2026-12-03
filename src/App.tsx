import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialId,
  CameraPresetId,
  CapturedLead,
  CounterMaterialId,
  DEFAULT_WHITE_LABEL,
  HARDWARE_FINISHES,
  HardwareFinishId,
  KENYAN_ESTATES,
  LAYOUT_OPTIONS,
  LayoutId,
  QuoteCartItem,
  WhiteLabelConfig,
  aggregateCartQuote,
  calculateQuoteBreakdown,
  formatKES,
} from './data/catalog';
import { StageViewportSection } from './components/StageViewportSection';
import { ActivePageMode } from './components/BottomNavBar';
import { CartQuotePage } from './components/CartQuotePage';
import { WhiteLabelModal } from './components/WhiteLabelModal';

export default function App() {
  // Active Page: 'studio' (Full 3D Studio with Span & Swatches) vs 'cart' (Quote Cart, Layout Review & KES Estimate)
  const [activePage, setActivePage] = useState<ActivePageMode>('studio');

  // 3D Studio Active Configuration State
  const [layoutId, setLayoutId] = useState<LayoutId>('l-shape');
  const [wallLengthMeters, setWallLengthMeters] = useState<number>(3.6);
  const [cabinetMaterialId, setCabinetMaterialId] =
    useState<CabinetMaterialId>('supagloss-white');
  const [counterMaterialId, setCounterMaterialId] =
    useState<CounterMaterialId>('white-quartz');
  const [hardwareFinishId, setHardwareFinishId] =
    useState<HardwareFinishId>('brushed-brass');

  // Quote Cart Items State
  const [cartItems, setCartItems] = useState<QuoteCartItem[]>([
    {
      id: 'initial-item-1',
      layoutId: 'l-shape',
      wallLengthMeters: 3.6,
      cabinetMaterialId: 'supagloss-white',
      counterMaterialId: 'white-quartz',
      hardwareFinishId: 'brushed-brass',
      quantity: 1,
      addedAt: 'Active configuration',
    },
  ]);

  // 3D Viewport Inspection Controls
  const [doorsOpen, setDoorsOpen] = useState<boolean>(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('overview');

  // Lead Capture State (Unlocks KES Estimate)
  const [leadUnlocked, setLeadUnlocked] = useState<boolean>(false);
  const [clientName, setClientName] = useState<string>('');
  const [clientWhatsapp, setClientWhatsapp] = useState<string>('+254 7');
  const [clientEstate, setClientEstate] = useState<string>(KENYAN_ESTATES[0]);
  const [formError, setFormError] = useState<string>('');

  // White-Label Studio Partner Configuration
  const [whiteLabel, setWhiteLabel] = useState<WhiteLabelConfig>(DEFAULT_WHITE_LABEL);
  const [studioModalOpen, setStudioModalOpen] = useState<boolean>(false);
  const [capturedLeads, setCapturedLeads] = useState<CapturedLead[]>([]);

  // Feedback Toast Notice
  const [copiedNotice, setCopiedNotice] = useState<string>('');
  const captureFnRef = useRef<(() => string) | null>(null);

  const showToast = (msg: string) => {
    setCopiedNotice(msg);
    setTimeout(() => setCopiedNotice(''), 3000);
  };

  const handleSelectLayout = useCallback((nextId: LayoutId) => {
    const found = LAYOUT_OPTIONS.find((l) => l.id === nextId);
    setLayoutId(nextId);
    if (found) {
      setWallLengthMeters(found.defaultLength);
    }
    setCameraPreset('overview');
  }, []);

  const handlePrevLayout = useCallback(() => {
    const idx = LAYOUT_OPTIONS.findIndex((l) => l.id === layoutId);
    const prevIdx = (idx - 1 + LAYOUT_OPTIONS.length) % LAYOUT_OPTIONS.length;
    handleSelectLayout(LAYOUT_OPTIONS[prevIdx].id);
  }, [layoutId, handleSelectLayout]);

  const handleNextLayout = useCallback(() => {
    const idx = LAYOUT_OPTIONS.findIndex((l) => l.id === layoutId);
    const nextIdx = (idx + 1) % LAYOUT_OPTIONS.length;
    handleSelectLayout(LAYOUT_OPTIONS[nextIdx].id);
  }, [layoutId, handleSelectLayout]);

  // Keyboard shortcuts: Left/Right Arrows to cycle layouts in 3D Studio
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' && activePage === 'studio') {
        handlePrevLayout();
      } else if (e.key === 'ArrowRight' && activePage === 'studio') {
        handleNextLayout();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePage, handlePrevLayout, handleNextLayout]);

  const currentLayout =
    LAYOUT_OPTIONS.find((l) => l.id === layoutId) || LAYOUT_OPTIONS[0];
  const currentCabinetMat =
    CABINET_MATERIALS.find((c) => c.id === cabinetMaterialId) ||
    CABINET_MATERIALS[0];
  const currentCounterMat =
    COUNTER_MATERIALS.find((c) => c.id === counterMaterialId) ||
    COUNTER_MATERIALS[0];
  const currentHardware =
    HARDWARE_FINISHES.find((h) => h.id === hardwareFinishId) ||
    HARDWARE_FINISHES[0];

  // Live quote for the single active 3D scene
  const studioQuote = calculateQuoteBreakdown(
    layoutId,
    wallLengthMeters,
    cabinetMaterialId,
    counterMaterialId,
    hardwareFinishId,
    whiteLabel
  );

  // Add current 3D Studio configuration to the Quote Cart
  const handleAddToCart = (andGoToCart: boolean) => {
    setCartItems((prev) => {
      // Check if an identical configuration or initial placeholder exists
      const existingIdx = prev.findIndex(
        (item) =>
          item.id === 'initial-item-1' ||
          (item.layoutId === layoutId &&
            Math.abs(item.wallLengthMeters - wallLengthMeters) < 0.05 &&
            item.cabinetMaterialId === cabinetMaterialId &&
            item.counterMaterialId === counterMaterialId &&
            item.hardwareFinishId === hardwareFinishId)
      );

      const newItem: QuoteCartItem = {
        id: `cart-${Date.now()}`,
        layoutId,
        wallLengthMeters,
        cabinetMaterialId,
        counterMaterialId,
        hardwareFinishId,
        quantity: 1,
        addedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      if (existingIdx !== -1 && prev[existingIdx].id === 'initial-item-1') {
        const updated = [...prev];
        updated[existingIdx] = newItem;
        return updated;
      }

      if (existingIdx !== -1 && !andGoToCart) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + 1,
        };
        return updated;
      }

      if (existingIdx !== -1 && andGoToCart) {
        return prev;
      }

      return [...prev, newItem];
    });

    if (andGoToCart) {
      setActivePage('cart');
      showToast(`${currentLayout.name} added to Quote Cart`);
    } else {
      showToast(`${currentLayout.name} (${wallLengthMeters.toFixed(1)}m) added to Cart`);
    }
  };

  const handleEditCartItemIn3D = (item: QuoteCartItem) => {
    setLayoutId(item.layoutId);
    setWallLengthMeters(item.wallLengthMeters);
    setCabinetMaterialId(item.cabinetMaterialId);
    setCounterMaterialId(item.counterMaterialId);
    setHardwareFinishId(item.hardwareFinishId);
    setActivePage('studio');
    showToast('Loaded item into 3D Studio for editing');
  };

  const handleUpdateCartItemQty = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, quantity: Math.max(1, item.quantity + delta) }
          : item
      )
    );
  };

  const handleUpdateCartItemSpec = (
    id: string,
    patch: Partial<
      Pick<
        QuoteCartItem,
        | 'wallLengthMeters'
        | 'cabinetMaterialId'
        | 'counterMaterialId'
        | 'hardwareFinishId'
      >
    >
  ) => {
    setCartItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );
  };

  const aggregatedQuote = aggregateCartQuote(cartItems, whiteLabel);

  const handleUnlockEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = clientName.trim();
    const digitsOnly = clientWhatsapp.replace(/[^0-9]/g, '');

    if (trimmedName.length < 2) {
      setFormError('Please enter your full name to personalize your estimate.');
      return;
    }
    if (digitsOnly.length < 9) {
      setFormError(
        'Please enter a valid Kenyan WhatsApp number (e.g. +254 712 345 678).'
      );
      return;
    }

    setFormError('');
    setLeadUnlocked(true);

    const newLead: CapturedLead = {
      id: `lead-${Date.now()}`,
      fullName: trimmedName,
      whatsapp: clientWhatsapp.trim(),
      estate: clientEstate,
      timeline: whiteLabel.fabricationWeeks,
      layoutName: `${cartItems.length} Item(s): ${cartItems
        .map(
          (i) =>
            LAYOUT_OPTIONS.find((l) => l.id === i.layoutId)?.shortLabel ||
            i.layoutId
        )
        .join(' + ')}`,
      wallLengthMeters: aggregatedQuote.effectiveRunMeters,
      cabinetMaterialName: currentCabinetMat.name,
      counterMaterialName: currentCounterMat.name,
      hardwareName: currentHardware.name,
      minKES: aggregatedQuote.minKES,
      maxKES: aggregatedQuote.maxKES,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setCapturedLeads((prev) => [newLead, ...prev]);
    showToast('KES Ballpark Estimate Unlocked');
  };

  const handleFillDemoLead = () => {
    setClientName('Wanjiku Mwangi');
    setClientWhatsapp('+254 722 841 902');
    setClientEstate('Kilimani / Kileleshwa');
    setFormError('');
  };

  const handleCaptureSnapshot = () => {
    if (!captureFnRef.current) return;
    const dataUrl = captureFnRef.current();
    const link = document.createElement('a');
    link.download = `${whiteLabel.studioName
      .toLowerCase()
      .replace(/\s+/g, '-')}-${layoutId}-${wallLengthMeters}m.png`;
    link.href = dataUrl;
    link.click();
    showToast('3D PNG Snapshot downloaded');
  };

  const buildWhatsAppSummaryText = () => {
    const itemLines = cartItems.map((item, idx) => {
      const lay =
        LAYOUT_OPTIONS.find((l) => l.id === item.layoutId) || LAYOUT_OPTIONS[0];
      const cab =
        CABINET_MATERIALS.find((c) => c.id === item.cabinetMaterialId) ||
        CABINET_MATERIALS[0];
      const stn =
        COUNTER_MATERIALS.find((c) => c.id === item.counterMaterialId) ||
        COUNTER_MATERIALS[0];
      return `${idx + 1}. ${lay.name} (${item.wallLengthMeters.toFixed(1)}m × Qty ${
        item.quantity
      }) — ${cab.shortName} + ${stn.shortName}`;
    });

    return [
      `Habari ${whiteLabel.studioName}, I customized a 3D quote:`,
      `• Client: ${clientName || 'Homeowner'} (${clientEstate})`,
      ...itemLines,
      `• Total Modules: ${aggregatedQuote.moduleCount} bays (~${aggregatedQuote.boardCountSheets} PG Bison sheets)`,
      `• Estimated Ballpark: ${formatKES(aggregatedQuote.minKES)} – ${formatKES(
        aggregatedQuote.maxKES
      )}`,
      `Please book my site measurement visit.`,
    ].join('\n');
  };

  const handleCopySpecSummary = async () => {
    const text = buildWhatsAppSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      showToast('Quote specification copied to clipboard');
    } catch {
      showToast('Specification ready');
    }
  };

  const whatsappDeepLink = `https://wa.me/${whiteLabel.whatsappNumber}?text=${encodeURIComponent(
    buildWhatsAppSummaryText()
  )}`;

  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div className="min-h-screen w-screen bg-[#f4f1ea] text-[#181615] flex flex-col">
      {/* Toast Feedback Banner */}
      {copiedNotice && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl bg-[#14532d] text-white text-xs font-semibold shadow-xl whitespace-nowrap">
          {copiedNotice}
        </div>
      )}

      {/* Main Content Area: Full-Screen 3D Studio OR Cart & Quote Page */}
      <main className="flex-1 w-full relative">
        {/* Page 1: Full-Screen 3D Studio Page (Layout Arrows + Wall Span + Board/Stone/Hardware Swatches + Add to Cart) */}
        <div
          className={
            activePage === 'studio'
              ? 'w-full h-[100dvh] sm:h-screen p-2 sm:p-4 block'
              : 'sr-only pointer-events-none h-0 overflow-hidden'
          }
        >
          <StageViewportSection
            layoutId={layoutId}
            wallLengthMeters={wallLengthMeters}
            cabinetMaterialId={cabinetMaterialId}
            counterMaterialId={counterMaterialId}
            hardwareFinishId={hardwareFinishId}
            doorsOpen={doorsOpen}
            cameraPreset={cameraPreset}
            onRegisterCapture={(fn) => {
              captureFnRef.current = fn;
            }}
            currentLayout={currentLayout}
            currentCabinetMat={currentCabinetMat}
            currentCounterMat={currentCounterMat}
            currentHardware={currentHardware}
            quote={studioQuote}
            whiteLabel={whiteLabel}
            cartCount={totalCartCount}
            onChangeWallLength={setWallLengthMeters}
            onSelectCabinetMaterial={setCabinetMaterialId}
            onSelectCounterMaterial={setCounterMaterialId}
            onSelectHardwareFinish={setHardwareFinishId}
            onSelectCameraPreset={setCameraPreset}
            onToggleDoors={() => setDoorsOpen((prev) => !prev)}
            onCaptureSnapshot={handleCaptureSnapshot}
            onPrevLayout={handlePrevLayout}
            onNextLayout={handleNextLayout}
            onOpenStudioConsole={() => setStudioModalOpen(true)}
            onAddToCart={handleAddToCart}
            onOpenCartPage={() => {
              // Sync active item into initial cart slot if still default
              handleAddToCart(true);
            }}
          />
        </div>

        {/* Page 2: Quote Cart, Layout Blueprint Review & Unlock KES Estimate Page */}
        {activePage === 'cart' && (
          <CartQuotePage
            cartItems={cartItems}
            aggregatedQuote={aggregatedQuote}
            whiteLabel={whiteLabel}
            leadUnlocked={leadUnlocked}
            clientName={clientName}
            onChangeClientName={setClientName}
            clientWhatsapp={clientWhatsapp}
            onChangeClientWhatsapp={setClientWhatsapp}
            clientEstate={clientEstate}
            onChangeClientEstate={setClientEstate}
            formError={formError}
            onFillDemoLead={handleFillDemoLead}
            onSubmitUnlock={handleUnlockEstimate}
            onReturnTo3DStudio={() => setActivePage('studio')}
            onOpenStudioConsole={() => setStudioModalOpen(true)}
            onEditCartItemIn3D={handleEditCartItemIn3D}
            onUpdateCartItemQty={handleUpdateCartItemQty}
            onUpdateCartItemSpec={handleUpdateCartItemSpec}
            onRemoveCartItem={handleRemoveCartItem}
            whatsappDeepLink={whatsappDeepLink}
            onCopySpecSummary={handleCopySpecSummary}
            onCaptureSnapshot={handleCaptureSnapshot}
          />
        )}
      </main>

      {/* White-Label Studio Partner Modal */}
      <WhiteLabelModal
        isOpen={studioModalOpen}
        onClose={() => setStudioModalOpen(false)}
        config={whiteLabel}
        onSaveConfig={(next) => setWhiteLabel(next)}
        capturedLeads={capturedLeads}
      />
    </div>
  );
}
