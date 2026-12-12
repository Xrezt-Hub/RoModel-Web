import React, { useEffect, useState } from 'react';
import {
  Box,
  Cpu,
  Download,
  FileCode2,
  Layers,
  Lightbulb,
  Play,
  Sparkles,
  ChevronDown,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Smartphone,
} from 'lucide-react';
import ViewportHero3D from './components/ViewportHero3D.jsx';
import PostFxPreview from './components/PostFxPreview.jsx';

const FEATURES = [
  {
    icon: Sparkles,
    accent: 'text-[#EA7600]',
    title: 'Google Filament 1.69.5 PBR',
    desc: 'Real-time Vulkan & OpenGL ES rendering with Studio IBL reflections, Godot-compatible PBR textures, and crisp 4-cascade 4096px shadows.',
    span: 'md:col-span-2',
  },
  {
    icon: Cpu,
    accent: 'text-[#38BDF8]',
    title: 'C++17 NDK Mesh Engine',
    desc: 'Native libromodel_core.so geometry engine featuring an 8-brush Sculpt Studio, Knife Tool, and procedural primitives.',
    span: 'md:col-span-1',
  },
  {
    icon: Play,
    accent: 'text-[#38BDF8]',
    title: 'R6/R15 Rigging & Timeline',
    desc: 'Official-spec Roblox R6 & R15 character templates, bone hierarchies, skinning, and a full keyframe animation timeline.',
    span: 'md:col-span-1',
  },
  {
    icon: Lightbulb,
    accent: 'text-[#EA7600]',
    title: 'All 5 Light Types & VFX',
    desc: 'Directional, Sun, Point, Spot, and Focused Spot lights with live shadow sliders plus a built-in particle VFX emitter engine.',
    span: 'md:col-span-1',
  },
  {
    icon: FileCode2,
    accent: 'text-emerald-400',
    title: 'Universal Import & Export',
    desc: 'Native .romodel projects alongside .obj, .stl, .glb, .rbxmx, .rbxm (inline MeshPart v2.00), and offscreen PNG renders.',
    span: 'md:col-span-1',
  },
  {
    icon: Layers,
    accent: 'text-[#EA7600]',
    title: 'Landscape Material You Studio',
    desc: 'Recursive hierarchy explorer with visibility checkboxes, unified collapsible transform inspector, and live RAM / resolution settings.',
    span: 'md:col-span-2',
  },
];

const SPECS = [
  { label: 'UI Framework', value: 'Kotlin + Jetpack Compose (M3)' },
  { label: '3D Renderer', value: 'Google Filament 1.69.5 (Vulkan / GLES)' },
  { label: 'Native Core', value: 'C++17 Android NDK (libromodel_core.so)' },
  { label: 'ABI Targets', value: 'arm64-v8a • armeabi-v7a • x86_64' },
];

const FAQS = [
  {
    q: 'Does this always download the latest build?',
    a: 'Yes. Every click streams the newest passing CI build APK directly from our secure build pipeline — no stale release pages or external redirects.',
  },
  {
    q: 'Which Android devices are supported?',
    a: 'RoModel ships as a universal APK supporting arm64-v8a, armeabi-v7a, and x86_64 devices on Android 8.0+ with automatic Vulkan or OpenGL ES backend selection.',
  },
  {
    q: 'Can I import models into Roblox Studio?',
    a: 'Yes. Export directly to .rbxm (with embedded MeshPart v2.00 geometry) or .rbxmx, or use standard .glb, .obj, and .stl formats for Blender, Godot, and Unity.',
  },
  {
    q: 'Why does Android ask to allow installs from this source?',
    a: 'Because the APK is distributed directly from the official RoModel studio site instead of the Play Store, Android prompts once to allow installing unknown apps from your browser.',
  },
];

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(bytes)) return null;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function formatRelativeTime(isoDate) {
  if (!isoDate) return null;
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export default function App() {
  const [buildInfo, setBuildInfo] = useState(null);
  const [downloadState, setDownloadState] = useState('idle'); // idle | fetching | downloading | done | error
  const [downloadError, setDownloadError] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    fetch('/api/build-info')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && !data.error) setBuildInfo(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleDirectDownload = async () => {
    if (downloadState === 'fetching' || downloadState === 'downloading') return;
    setDownloadError('');
    setDownloadState('fetching');

    try {
      const response = await fetch('/api/download-latest-apk', { cache: 'no-store' });
      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        throw new Error(errPayload.error || `Server returned ${response.status}`);
      }

      setDownloadState('downloading');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const filename = buildInfo?.buildNumber
        ? `RoModel-build-${buildInfo.buildNumber}.apk`
        : 'RoModel-latest.apk';

      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 15000);

      setDownloadState('done');
      setTimeout(() => setDownloadState('idle'), 4500);
    } catch (err) {
      setDownloadError(err?.message || 'Unable to fetch latest build right now.');
      setDownloadState('error');
    }
  };

  const sizeLabel = formatBytes(buildInfo?.sizeBytes);
  const updatedLabel = formatRelativeTime(buildInfo?.updatedAt);

  return (
    <div className="min-h-screen bg-[#0D0F14] text-slate-100">
      {/* Sticky Glassmorphic Navbar */}
      <header className="sticky top-0 z-50 border-b border-[#232938]/80 bg-[#0D0F14]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#EA7600] to-[#FF9224] text-white shadow-lg shadow-[#EA7600]/25">
              <Box className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                RoModel
              </span>
              <span className="ml-2 hidden rounded-md border border-[#232938] bg-[#151922] px-1.5 py-0.5 font-mono text-[10px] text-[#38BDF8] sm:inline-block">
                ANDROID STUDIO
              </span>
            </div>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex">
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#postfx" className="transition hover:text-white">
              Post-FX
            </a>
            <a href="#architecture" className="transition hover:text-white">
              Architecture
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <button
            type="button"
            onClick={handleDirectDownload}
            className="inline-flex items-center gap-2 rounded-xl bg-[#EA7600] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#FF850A] active:scale-[0.98]"
          >
            <Download className="h-4 w-4" />
            <span>Download APK</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="studio-grid relative overflow-hidden border-b border-[#232938]">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-[#EA7600]/10 blur-[120px]" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
          {/* Left Copy + Direct Download Card */}
          <div className="lg:col-span-6">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#232938] bg-[#151922]/90 px-3.5 py-1.5 font-mono text-xs text-slate-300">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#EA7600]" />
              <span>Filament 1.69.5 • Vulkan PBR • C++17 NDK</span>
            </div>

            <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Desktop-Class 3D Studio.{' '}
              <span className="bg-gradient-to-r from-[#EA7600] via-[#FF9B3D] to-[#38BDF8] bg-clip-text text-transparent">
                Built for Android.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Model, sculpt, rig R6/R15 characters, light scenes with 4096px shadows, and export
              directly to <span className="font-mono text-slate-100">.rbxm</span>,{' '}
              <span className="font-mono text-slate-100">.glb</span>, and{' '}
              <span className="font-mono text-slate-100">.obj</span> — all in a landscape-first
              Material You workspace.
            </p>

            {/* Blender-Style Direct Download Card */}
            <div className="glass-panel amber-glow mt-8 rounded-2xl p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={handleDirectDownload}
                  disabled={downloadState === 'fetching' || downloadState === 'downloading'}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#EA7600] to-[#FF8A1E] px-6 py-3.5 font-display text-base font-bold text-white shadow-lg shadow-[#EA7600]/30 transition hover:brightness-110 active:scale-[0.98] disabled:cursor-wait disabled:opacity-80 sm:w-auto"
                >
                  {downloadState === 'fetching' || downloadState === 'downloading' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : downloadState === 'done' ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    <Download className="h-5 w-5" />
                  )}
                  <span>
                    {downloadState === 'fetching' && 'Fetching latest build…'}
                    {downloadState === 'downloading' && 'Downloading APK…'}
                    {downloadState === 'done' && 'Download Started!'}
                    {(downloadState === 'idle' || downloadState === 'error') &&
                      'Download RoModel APK'}
                  </span>
                </button>

                <div className="flex items-center gap-2 font-mono text-xs text-slate-400">
                  <Smartphone className="h-4 w-4 text-[#38BDF8]" />
                  <span>Direct Install • No Redirect</span>
                </div>
              </div>

              {/* Live Build Metadata Strip */}
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-[#232938] pt-3.5 font-mono text-xs text-slate-400">
                <span className="text-slate-200">
                  {buildInfo?.buildNumber ? `Build #${buildInfo.buildNumber}` : 'Latest CI Build'}
                </span>
                <span>•</span>
                <span>Universal APK</span>
                {sizeLabel && (
                  <>
                    <span>•</span>
                    <span>{sizeLabel}</span>
                  </>
                )}
                {updatedLabel && (
                  <>
                    <span>•</span>
                    <span>Updated {updatedLabel}</span>
                  </>
                )}
                {buildInfo?.shortSha && (
                  <>
                    <span>•</span>
                    <span className="text-[#38BDF8]">{buildInfo.shortSha}</span>
                  </>
                )}
              </div>

              {downloadState === 'error' && (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{downloadError}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Interactive 3D Viewport */}
          <div className="lg:col-span-6">
            <ViewportHero3D />
          </div>
        </div>
      </section>

      {/* Bento Feature Grid */}
      <section id="features" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-widest text-[#EA7600]">
            Studio Toolset
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Everything you expect from a real 3D viewport.
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`glass-panel group rounded-2xl p-6 transition hover:border-slate-600 ${feat.span}`}
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#232938] bg-[#0D0F14]">
                  <Icon className={`h-5 w-5 ${feat.accent}`} />
                </div>
                <h3 className="font-display text-xl font-bold text-white">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Post-Processing Pipeline */}
      <section id="postfx" className="border-y border-[#232938] bg-[#0A0C10]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
          <div className="mb-10 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-widest text-[#38BDF8]">
              Real-Time Post-FX
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Switch tone mappers &amp; passes live.
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Toggle ACES, AgX, Filmic, Linear, Bloom, SSAO, Vignette, and FXAA directly inside
              your mobile viewport.
            </p>
          </div>
          <PostFxPreview />
        </div>
      </section>

      {/* Architecture Spec Strip */}
      <section id="architecture" className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="glass-panel cyan-glow rounded-2xl p-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#38BDF8]">
                Engine Architecture
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                Zero-compromise native mobile stack.
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              com.logosforgestudios.romodel
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SPECS.map((spec) => (
              <div
                key={spec.label}
                className="rounded-xl border border-[#232938] bg-[#0D0F14]/75 p-4"
              >
                <p className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  {spec.label}
                </p>
                <p className="mt-1.5 font-display text-sm font-semibold text-white">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="mx-auto max-w-4xl px-5 pb-24 sm:px-8">
        <div className="mb-8 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-[#EA7600]">FAQ</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-white">Common Questions</h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="glass-panel overflow-hidden rounded-xl">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left"
                >
                  <span className="font-display text-base font-semibold text-white">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-[#EA7600]' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[#232938] px-5 py-4 text-sm leading-relaxed text-slate-400">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#232938] bg-[#0A0C10]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-5 py-8 text-xs text-slate-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <Box className="h-4 w-4 text-[#EA7600]" />
            <span className="font-display font-semibold text-slate-300">RoModel Studio</span>
            <span>• LogosForge Studios</span>
          </div>
          <p className="font-mono">Direct Latest-Build Delivery • Android 8.0+</p>
        </div>
      </footer>
    </div>
  );
}
