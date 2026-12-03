import React, { useState } from 'react';
import {
  CABINET_MATERIALS,
  COUNTER_MATERIALS,
  CabinetMaterialId,
  CabinetMaterialOption,
  CameraPresetId,
  CounterMaterialId,
  CounterMaterialOption,
  HARDWARE_FINISHES,
  HardwareFinishId,
  HardwareFinishOption,
  LAYOUT_OPTIONS,
  LayoutOption,
  QuoteBreakdown,
  WhiteLabelConfig,
} from '../data/catalog';
import { Viewport3D, Viewport3DProps } from './Viewport3D';
import {
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  DoorOpen,
  Eye,
  Plus,
  ShoppingBag,
  Sliders,
  SlidersHorizontal,
} from 'lucide-react';

interface StageViewportSectionProps extends Viewport3DProps {
  currentLayout: LayoutOption;
  currentCabinetMat: CabinetMaterialOption;
  currentCounterMat: CounterMaterialOption;
  currentHardware: HardwareFinishOption;
  quote: QuoteBreakdown;
  whiteLabel: WhiteLabelConfig;
  cartCount: number;
  onChangeWallLength: (meters: number) => void;
  onSelectCabinetMaterial: (id: CabinetMaterialId) => void;
  onSelectCounterMaterial: (id: CounterMaterialId) => void;
  onSelectHardwareFinish: (id: HardwareFinishId) => void;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
  onToggleDoors: () => void;
  onCaptureSnapshot: () => void;
  onPrevLayout: () => void;
  onNextLayout: () => void;
  onOpenStudioConsole: () => void;
  onAddToCart: (andGoToCart: boolean) => void;
  onOpenCartPage: () => void;
}

type StudioDockTab = 'span' | 'board' | 'stone' | 'hardware';

export const StageViewportSection: React.FC<StageViewportSectionProps> = ({
  layoutId,
  wallLengthMeters,
  cabinetMaterialId,
  counterMaterialId,
  hardwareFinishId,
  doorsOpen,
  cameraPreset,
  onRegisterCapture,
  currentLayout,
  currentCabinetMat,
  currentCounterMat,
  currentHardware,
  quote,
  whiteLabel,
  cartCount,
  onChangeWallLength,
  onSelectCabinetMaterial,
  onSelectCounterMaterial,
  onSelectHardwareFinish,
  onSelectCameraPreset,
  onToggleDoors,
  onCaptureSnapshot,
  onPrevLayout,
  onNextLayout,
  onOpenStudioConsole,
  onAddToCart,
  onOpenCartPage,
}) => {
  const [activeDockTab, setActiveDockTab] = useState<StudioDockTab>('span');
  const [dockMinimized, setDockMinimized] = useState<boolean>(false);

  const layoutIndex = LAYOUT_OPTIONS.findIndex((l) => l.id === layoutId);
  const totalLayouts = LAYOUT_OPTIONS.length;
  const prevLayout =
    LAYOUT_OPTIONS[(layoutIndex - 1 + totalLayouts) % totalLayouts];
  const nextLayout = LAYOUT_OPTIONS[(layoutIndex + 1) % totalLayouts];

  return (
    <section
      aria-label="Interactive 3D Architectural Showroom Stage"
      className="relative w-full h-full bg-[#e6e0d6] rounded-2xl sm:rounded-3xl border border-[#d6cfc2] shadow-sm overflow-hidden flex flex-col justify-between select-none"
    >
      {/* Main 3D WebGL Canvas Area */}
      <div className="relative flex-1 w-full h-full overflow-hidden">
        <Viewport3D
          layoutId={layoutId}
          wallLengthMeters={wallLengthMeters}
          cabinetMaterialId={cabinetMaterialId}
          counterMaterialId={counterMaterialId}
          hardwareFinishId={hardwareFinishId}
          doorsOpen={doorsOpen}
          cameraPreset={cameraPreset}
          onRegisterCapture={onRegisterCapture}
        />

        {/* Unified Top Bar: Prevents Left/Right Overlap on Mobile while keeping desktop positions */}
        <div className="absolute top-2.5 inset-x-2.5 sm:top-4 sm:inset-x-4 z-10 flex items-center justify-between gap-1.5 pointer-events-none">
          {/* Top-Left Floating Showroom Topology Pill & Arrow Switcher */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-1.5 bg-white/95 border border-[#d8d0c3] rounded-xl sm:rounded-2xl p-1 sm:p-1.5 shadow-md min-w-0">
            <button
              type="button"
              onClick={onPrevLayout}
              className="min-h-[32px] min-w-[32px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] text-[#181615] transition-colors shrink-0"
              title={`Previous Layout: ${prevLayout.name}`}
              aria-label="Previous 3D Layout"
            >
              <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>

            <div className="px-1 sm:px-2 min-w-0">
              <div className="text-[9px] sm:text-[10px] font-mono-tabular uppercase tracking-wider text-[#7a7066] truncate">
                <span className="hidden sm:inline">{whiteLabel.studioName} · </span>
                0{layoutIndex + 1} / 0{totalLayouts}
              </div>
              <div className="font-display text-xs sm:text-base font-semibold text-[#181615] leading-tight truncate max-w-[112px] sm:max-w-none">
                {currentLayout.name}
              </div>
            </div>

            <button
              type="button"
              onClick={onNextLayout}
              className="min-h-[32px] min-w-[32px] sm:min-h-[38px] sm:min-w-[38px] flex items-center justify-center rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] text-[#181615] transition-colors shrink-0"
              title={`Next Layout: ${nextLayout.name}`}
              aria-label="Next 3D Layout"
            >
              <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>
          </div>

          {/* Top-Right Studio Actions (Camera Angle, Doors, Export PNG, Partner Console, Cart Badge) */}
          <div className="pointer-events-auto flex items-center gap-1 sm:gap-2 shrink-0">
            <div className="hidden lg:inline-flex items-center gap-1 p-1 rounded-2xl bg-white/95 border border-[#d8d0c3] shadow-md">
              {(
                [
                  { id: 'overview', label: '3D Orbit' },
                  { id: 'detail', label: 'Close-Up' },
                  { id: 'plan', label: 'Top Plan' },
                ] as { id: CameraPresetId; label: string }[]
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCameraPreset(cam.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    cameraPreset === cam.id
                      ? 'bg-[#14532d] text-white font-semibold'
                      : 'text-[#4a453f] hover:text-[#181615] hover:bg-[#f2eee6]'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{cam.label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onToggleDoors}
              className={`min-h-[34px] min-w-[34px] sm:min-h-[42px] sm:min-w-[42px] p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl border shadow-md transition-colors flex items-center justify-center shrink-0 ${
                doorsOpen
                  ? 'bg-[#9a6b32] border-[#825826] text-white'
                  : 'bg-white/95 hover:bg-white border-[#d8d0c3] text-[#181615]'
              }`}
              title={doorsOpen ? 'Close Cabinet Doors' : 'Open Cabinet Doors'}
              aria-label={doorsOpen ? 'Close Cabinet Doors' : 'Open Cabinet Doors'}
            >
              <DoorOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            <button
              type="button"
              onClick={onCaptureSnapshot}
              className="min-h-[34px] min-w-[34px] sm:min-h-[42px] sm:min-w-[42px] p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] text-[#181615] shadow-md transition-colors flex items-center justify-center shrink-0"
              title="Download 3D PNG Render"
              aria-label="Download 3D PNG Render"
            >
              <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>

            <button
              type="button"
              onClick={onOpenStudioConsole}
              className="min-h-[34px] min-w-[34px] sm:min-h-[42px] sm:min-w-[42px] p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] text-[#181615] shadow-md transition-colors flex items-center justify-center shrink-0"
              title="Open White-Label Studio Partner Console"
              aria-label="Open White-Label Studio Partner Console"
            >
              <Sliders className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#14532d]" />
            </button>

            <button
              type="button"
              onClick={onOpenCartPage}
              className="relative min-h-[34px] min-w-[34px] sm:min-h-[42px] sm:min-w-[42px] p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-[#181615] hover:bg-[#2b2724] text-white shadow-md transition-colors flex items-center justify-center shrink-0"
              title={`View Quote Cart (${cartCount})`}
              aria-label={`View Quote Cart (${cartCount} items)`}
            >
              <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-400" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 min-w-[16px] h-[16px] sm:min-w-[18px] sm:h-[18px] px-1 rounded-full bg-[#14532d] border border-white text-[9px] sm:text-[10px] font-mono-tabular font-bold text-white flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Left Arrow Paddle on 3D Stage (Hidden on small mobile screens to keep 3D model unobstructed) */}
        <button
          type="button"
          onClick={onPrevLayout}
          className="hidden sm:flex group absolute left-4 top-[42%] -translate-y-1/2 z-10 min-h-[46px] px-3 py-2 rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] hover:border-[#14532d] text-[#181615] shadow-lg transition-all items-center gap-2"
          aria-label={`Previous layout: ${prevLayout.name}`}
        >
          <ChevronLeft className="w-5 h-5 text-[#14532d] group-hover:-translate-x-0.5 transition-transform" />
          <div className="hidden md:block text-left pr-1">
            <div className="text-[10px] text-[#7a7066] leading-none">Prev Layout</div>
            <div className="text-xs font-semibold text-[#181615] mt-0.5 whitespace-nowrap">
              {prevLayout.shortLabel}
            </div>
          </div>
        </button>

        {/* Right Arrow Paddle on 3D Stage (Hidden on small mobile screens to keep 3D model unobstructed) */}
        <button
          type="button"
          onClick={onNextLayout}
          className="hidden sm:flex group absolute right-4 top-[42%] -translate-y-1/2 z-10 min-h-[46px] px-3 py-2 rounded-2xl bg-white/95 hover:bg-white border border-[#d8d0c3] hover:border-[#14532d] text-[#181615] shadow-lg transition-all items-center gap-2"
          aria-label={`Next layout: ${nextLayout.name}`}
        >
          <div className="hidden md:block text-right pl-1">
            <div className="text-[10px] text-[#7a7066] leading-none">Next Layout</div>
            <div className="text-xs font-semibold text-[#181615] mt-0.5 whitespace-nowrap">
              {nextLayout.shortLabel}
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-[#14532d] group-hover:translate-x-0.5 transition-transform" />
        </button>

        {/* ==================================================================== */}
        {/* LIVE 3D STUDIO CUSTOMIZATION DOCK (Wall Span, Board, Stone, Hardware */}
        {/* + Add to Cart Button right inside the 3D Studio!)                    */}
        {/* ==================================================================== */}
        <div className="absolute bottom-2.5 sm:bottom-4 left-1/2 -translate-x-1/2 z-20 w-[95vw] sm:w-[96vw] max-w-[920px]">
          <div className="rounded-2xl sm:rounded-3xl bg-white/95 border border-[#d5cdc0] shadow-2xl overflow-hidden">
            {/* Top Bar of 3D Studio Dock: 4 Live Swatch/Span Tabs + Add to Cart CTA */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2 sm:py-2.5 bg-[#f7f4ed] border-b border-[#e4ded3]">
              {/* 4 Customization Tabs — Fitted cleanly on mobile */}
              <div className="grid grid-cols-4 sm:flex items-center gap-1 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setActiveDockTab('span');
                    setDockMinimized(false);
                  }}
                  className={`min-h-[32px] sm:min-h-[36px] px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-colors flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'span' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#14532d] shrink-0" />
                  <span className="sm:hidden">{wallLengthMeters.toFixed(1)}m</span>
                  <span className="hidden sm:inline">
                    1. Wall Span ({wallLengthMeters.toFixed(1)}m)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveDockTab('board');
                    setDockMinimized(false);
                  }}
                  className={`min-h-[32px] sm:min-h-[36px] px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-colors flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'board' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${currentCabinetMat.swatchHex} 55%, ${currentCabinetMat.secondaryHex} 100%)`,
                    }}
                  />
                  <span className="sm:hidden">Board</span>
                  <span className="hidden sm:inline">2. Board</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveDockTab('stone');
                    setDockMinimized(false);
                  }}
                  className={`min-h-[32px] sm:min-h-[36px] px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-colors flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'stone' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${currentCounterMat.swatchHex} 55%, ${currentCounterMat.veinHex} 100%)`,
                    }}
                  />
                  <span className="sm:hidden">Stone</span>
                  <span className="hidden sm:inline">3. Stone</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveDockTab('hardware');
                    setDockMinimized(false);
                  }}
                  className={`min-h-[32px] sm:min-h-[36px] px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold transition-colors flex items-center justify-center sm:justify-start gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 ${
                    activeDockTab === 'hardware' && !dockMinimized
                      ? 'bg-[#181615] text-white'
                      : 'text-[#5c554d] hover:text-[#181615] hover:bg-[#ebe5da]'
                  }`}
                >
                  <span
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full border border-black/25 shrink-0"
                    style={{ backgroundColor: currentHardware.swatchHex }}
                  />
                  <span className="sm:hidden">Hardware</span>
                  <span className="hidden sm:inline">4. Hardware</span>
                </button>
              </div>

              {/* Right Side: Add to Quote Cart + Collapse Dock Toggle */}
              <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto sm:ml-auto shrink-0 pt-1 sm:pt-0 border-t border-[#e4ded3]/70 sm:border-t-0">
                <button
                  type="button"
                  onClick={() => onAddToCart(false)}
                  className="min-h-[34px] sm:min-h-[38px] px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#ebe6dc] hover:bg-[#dfd8ca] border border-[#cfc7b8] text-[11px] sm:text-xs font-semibold text-[#181615] transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
                  title="Add current 3D configuration to cart and stay in 3D Studio"
                >
                  <Plus className="w-3.5 h-3.5 text-[#14532d]" />
                  <span>Add Item</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAddToCart(true)}
                  className="flex-1 sm:flex-initial min-h-[34px] sm:min-h-[38px] px-3 sm:px-4 py-1 sm:py-1.5 rounded-lg sm:rounded-xl bg-[#14532d] hover:bg-[#166534] active:scale-[0.99] text-[11px] sm:text-xs font-semibold text-white shadow-sm transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Add to Cart & Quote</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDockMinimized((prev) => !prev)}
                  className="min-h-[34px] sm:min-h-[38px] min-w-[34px] sm:min-w-[36px] px-2 rounded-lg sm:rounded-xl bg-white hover:bg-[#efeae0] border border-[#d6cfc2] text-xs text-[#5c554d] flex items-center justify-center shrink-0"
                  title={dockMinimized ? 'Expand Studio Controls' : 'Minimize Studio Controls'}
                  aria-label="Toggle Studio Customization Dock"
                >
                  {dockMinimized ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Active Customization Tray Body */}
            {!dockMinimized && (
              <div className="p-2.5 sm:p-4 bg-white">
                {/* TAB 1: WALL SPAN CALIBRATOR */}
                {activeDockTab === 'span' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4">
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
                        <span className="font-semibold text-[#181615] truncate">
                          Wall Span (2.0m – 6.0m)
                        </span>
                        <span className="font-mono-tabular font-bold text-[#14532d] shrink-0">
                          {wallLengthMeters.toFixed(1)}m · {quote.moduleCount} Bays · ~{quote.boardCountSheets} Sheets
                        </span>
                      </div>

                      <div className="flex items-center gap-2 sm:gap-2.5">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeWallLength(
                              Math.max(2.0, Number((wallLengthMeters - 0.2).toFixed(1)))
                            )
                          }
                          className="min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[11px] sm:text-xs font-mono-tabular font-semibold text-[#181615] shrink-0"
                        >
                          -0.2m
                        </button>

                        <input
                          type="range"
                          min={2.0}
                          max={6.0}
                          step={0.2}
                          value={wallLengthMeters}
                          onChange={(e) =>
                            onChangeWallLength(parseFloat(e.target.value))
                          }
                          className="w-full touch-slider"
                          aria-label="Primary Wall Span Slider"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            onChangeWallLength(
                              Math.min(6.0, Number((wallLengthMeters + 0.2).toFixed(1)))
                            )
                          }
                          className="min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-3 rounded-lg sm:rounded-xl bg-[#f4f1ea] hover:bg-[#e8e2d6] border border-[#d6cfc2] text-[11px] sm:text-xs font-mono-tabular font-semibold text-[#181615] shrink-0"
                        >
                          +0.2m
                        </button>
                      </div>
                    </div>

                    {/* Quick Room Span Presets */}
                    <div className="grid grid-cols-4 sm:flex items-center gap-1.5 shrink-0">
                      {[2.4, 3.6, 4.8, 6.0].map((presetLen) => {
                        const isCurrent =
                          Math.abs(wallLengthMeters - presetLen) < 0.05;
                        return (
                          <button
                            key={presetLen}
                            type="button"
                            onClick={() => onChangeWallLength(presetLen)}
                            className={`min-h-[30px] sm:min-h-[38px] px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-mono-tabular transition-colors ${
                              isCurrent
                                ? 'bg-[#14532d] text-white font-semibold'
                                : 'bg-[#f4f1ea] text-[#5c554d] hover:text-[#181615] border border-[#dcd5c7]'
                            }`}
                          >
                            {presetLen.toFixed(1)}m
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* TAB 2: KENYAN CABINET BOARD SWATCHES (COLORS ONLY + ARROWS) */}
                {activeDockTab === 'board' && (
                  <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-5 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = CABINET_MATERIALS.findIndex(
                          (m) => m.id === cabinetMaterialId
                        );
                        const prev =
                          CABINET_MATERIALS[
                            (idx - 1 + CABINET_MATERIALS.length) %
                              CABINET_MATERIALS.length
                          ];
                        onSelectCabinetMaterial(prev.id);
                      }}
                      className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] active:scale-95 border border-[#d6cfc2] flex items-center justify-center text-[#181615] transition-all shrink-0"
                      aria-label="Previous Board Color"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-[#14532d]" />
                    </button>

                    <div className="flex items-center justify-center gap-2.5 sm:gap-4">
                      {CABINET_MATERIALS.map((mat) => {
                        const active = mat.id === cabinetMaterialId;
                        return (
                          <button
                            key={mat.id}
                            type="button"
                            onClick={() => onSelectCabinetMaterial(mat.id)}
                            aria-label="Select Board Color Swatch"
                            className={`relative w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl transition-all flex items-center justify-center shrink-0 ${
                              active
                                ? 'ring-2 sm:ring-3 ring-[#14532d] ring-offset-2 ring-offset-white scale-105 shadow-md'
                                : 'border border-black/20 opacity-80 hover:opacity-100 hover:scale-105'
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${mat.swatchHex} 55%, ${mat.secondaryHex} 100%)`,
                            }}
                          >
                            {active && (
                              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/90 shadow-xs flex items-center justify-center">
                                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#14532d]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const idx = CABINET_MATERIALS.findIndex(
                          (m) => m.id === cabinetMaterialId
                        );
                        const next =
                          CABINET_MATERIALS[
                            (idx + 1) % CABINET_MATERIALS.length
                          ];
                        onSelectCabinetMaterial(next.id);
                      }}
                      className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] active:scale-95 border border-[#d6cfc2] flex items-center justify-center text-[#181615] transition-all shrink-0"
                      aria-label="Next Board Color"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#14532d]" />
                    </button>
                  </div>
                )}

                {/* TAB 3: WORKTOP STONE SWATCHES (COLORS ONLY + ARROWS) */}
                {activeDockTab === 'stone' && (
                  <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-5 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = COUNTER_MATERIALS.findIndex(
                          (s) => s.id === counterMaterialId
                        );
                        const prev =
                          COUNTER_MATERIALS[
                            (idx - 1 + COUNTER_MATERIALS.length) %
                              COUNTER_MATERIALS.length
                          ];
                        onSelectCounterMaterial(prev.id);
                      }}
                      className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] active:scale-95 border border-[#d6cfc2] flex items-center justify-center text-[#181615] transition-all shrink-0"
                      aria-label="Previous Stone Color"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-[#14532d]" />
                    </button>

                    <div className="flex items-center justify-center gap-3 sm:gap-4">
                      {COUNTER_MATERIALS.map((stone) => {
                        const active = stone.id === counterMaterialId;
                        return (
                          <button
                            key={stone.id}
                            type="button"
                            onClick={() => onSelectCounterMaterial(stone.id)}
                            aria-label="Select Stone Color Swatch"
                            className={`relative w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl transition-all flex items-center justify-center shrink-0 ${
                              active
                                ? 'ring-2 sm:ring-3 ring-[#14532d] ring-offset-2 ring-offset-white scale-105 shadow-md'
                                : 'border border-black/20 opacity-80 hover:opacity-100 hover:scale-105'
                            }`}
                            style={{
                              background: `linear-gradient(135deg, ${stone.swatchHex} 55%, ${stone.veinHex} 100%)`,
                            }}
                          >
                            {active && (
                              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/90 shadow-xs flex items-center justify-center">
                                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#14532d]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const idx = COUNTER_MATERIALS.findIndex(
                          (s) => s.id === counterMaterialId
                        );
                        const next =
                          COUNTER_MATERIALS[
                            (idx + 1) % COUNTER_MATERIALS.length
                          ];
                        onSelectCounterMaterial(next.id);
                      }}
                      className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] active:scale-95 border border-[#d6cfc2] flex items-center justify-center text-[#181615] transition-all shrink-0"
                      aria-label="Next Stone Color"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#14532d]" />
                    </button>
                  </div>
                )}

                {/* TAB 4: HARDWARE TRIM SWATCHES (COLORS ONLY + ARROWS) */}
                {activeDockTab === 'hardware' && (
                  <div className="flex items-center justify-between sm:justify-center gap-2 sm:gap-5 py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const idx = HARDWARE_FINISHES.findIndex(
                          (h) => h.id === hardwareFinishId
                        );
                        const prev =
                          HARDWARE_FINISHES[
                            (idx - 1 + HARDWARE_FINISHES.length) %
                              HARDWARE_FINISHES.length
                          ];
                        onSelectHardwareFinish(prev.id);
                      }}
                      className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] active:scale-95 border border-[#d6cfc2] flex items-center justify-center text-[#181615] transition-all shrink-0"
                      aria-label="Previous Hardware Color"
                    >
                      <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-[#14532d]" />
                    </button>

                    <div className="flex items-center justify-center gap-3 sm:gap-4">
                      {HARDWARE_FINISHES.map((hw) => {
                        const active = hw.id === hardwareFinishId;
                        return (
                          <button
                            key={hw.id}
                            type="button"
                            onClick={() => onSelectHardwareFinish(hw.id)}
                            aria-label="Select Hardware Color Swatch"
                            className={`relative w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl transition-all flex items-center justify-center shrink-0 ${
                              active
                                ? 'ring-2 sm:ring-3 ring-[#14532d] ring-offset-2 ring-offset-white scale-105 shadow-md'
                                : 'border border-black/20 opacity-80 hover:opacity-100 hover:scale-105'
                            }`}
                            style={{ backgroundColor: hw.swatchHex }}
                          >
                            {active && (
                              <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-white/90 shadow-xs flex items-center justify-center">
                                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#14532d]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const idx = HARDWARE_FINISHES.findIndex(
                          (h) => h.id === hardwareFinishId
                        );
                        const next =
                          HARDWARE_FINISHES[
                            (idx + 1) % HARDWARE_FINISHES.length
                          ];
                        onSelectHardwareFinish(next.id);
                      }}
                      className="min-h-[38px] min-w-[38px] sm:min-h-[44px] sm:min-w-[44px] rounded-xl sm:rounded-2xl bg-[#f4f1ea] hover:bg-[#e8e2d6] active:scale-95 border border-[#d6cfc2] flex items-center justify-center text-[#181615] transition-all shrink-0"
                      aria-label="Next Hardware Color"
                    >
                      <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-[#14532d]" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
