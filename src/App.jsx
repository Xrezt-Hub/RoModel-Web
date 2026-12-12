import React, { useEffect, useState } from 'react';
import {
  Box,
  Cpu,
  Download,
  Layers,
  Lightbulb,
  Sliders,
  Sparkles,
  CheckCircle2,
  ChevronDown,
  Smartphone,
  FileCode2,
  ShieldCheck,
  Loader2,
  Move3d,
} from 'lucide-react';
import StudioViewport3D from './components/StudioViewport3D';

const FEATURES = [
  {
    icon: Sparkles,
    title: 'Google Filament 1.69.5 PBR',
    badge: 'Vulkan & GLES',
    description:
      'Real-time physically based rendering with Studio IBL reflections, 4-cascade 4096px shadows, and zero-GC frame pacing on mobile GPUs.',
    span: 'md:col-span-2',
  },
  {
    icon: Cpu,
    title: 'C++17 NDK Mesh Engine',
    badge: 'libromodel_core.so',
    description:
      'Native geometry pipeline powering an 8-brush Sculpt Studio, Knife Tool plane cuts, and procedural primitives at desktop speed.',
    span: 'md:col-span-1',
  },
  {
    icon: Move3d,
    title: 'R6 / R15 Rigging & Keyframes',
    badge: 'Roblox Ready',
    description:
      'Official-spec R6 and R15 character templates, recursive bone hierarchies, skinning weights, and a frame-accurate keyframe timeline.',
    span: 'md:col-span-1',
  },
  {
    icon: Lightbulb,
    title: 'All 5 Studio Light Types + VFX',
    badge: 'Dynamic Shadows',
    description:
      'Directional, Sun, Point, Spot, and Focused Spot lights with live shadow sliders alongside multi-preset particle VFX emitters.',
    span: 'md:col-span-1',
  },
  {
    icon: FileCode2,
    title: 'Universal Import & Export',
    badge: '6+ Formats',
    description:
      'Import and export .obj, .stl, .glb, .rbxmx, .rbxm (v2.00 MeshPart), native .romodel projects, and offscreen PNG studio renders.',
    span: 'md:col-span-1',
  },
  {
    icon: Layers,
    title: 'Landscape Material You Studio',
    badge: 'Mobile-First UX',
    description:
      'Recursive scene hierarchy, collapsible unlimited-precision transform inspector, Roblox-style viewport joystick, and live RAM monitor.',
    span: 'md:col-span-2',
  },
];

const SPECS = [
  { label: 'Renderer', value: 'Google Filament 1.69.5 (Vulkan / OpenGL ES)' },
  { label: 'Native Core', value: 'C++17 Android NDK (libromodel_core.so)' },
  { label: 'UI Framework', value: 'Kotlin + Jetpack Compose (Material You)' },
  { label: 'Architectures', value: 'arm64-v8a • armeabi-v7a • x86_64' },
];

const FAQS = [
  {
    q: 'Does this download the latest automated build?',
    a: 'Yes. Every click pulls the newest compiled APK directly from our build server — no waiting for manual release tags and no external redirects.',
  },
  {
    q: 'Can I import models into Roblox Studio or Blender?',
    a: 'Yes. RoModel exports standard .glb, .obj, and .stl for Blender/Godot/Unity, plus .rbxmx and .rbxm (with embedded MeshPart v2.00 geometry) for Roblox Studio.',
  },
  {
    q: 'What Android devices are supported?',
    a: 'RoModel ships as a universal APK supporting Android 8.0+ across arm64-v8a, armeabi-v7a, and x86_64 with both Vulkan and OpenGL ES fallback.',
  },
  {
    q: 'How do I install the APK on Android?',
    a: 'Tap Download RoModel APK, open the downloaded file from your notification shade or Files app, and allow installing unknown apps for your browser when prompted.',
  },
];

function timeAgo(iso) {
  if (!iso) return 'Just updated';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return 'Updated just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `Updated ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Updated ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `Updated ${days}d ago`;
}

export default function App() {
  const [buildInfo, setBuildInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(true);
  const [downloadState, setDownloadState] = useState('idle'); // idle | fetching | downloading | done | error
  const [downloadMsg, setDownloadMsg] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  // Interactive viewport controls
  const [toneMapping, setToneMapping] = useState('ACES');
  const [wireframe, setWireframe] = useState(false);
  const [bloomGlow, setBloomGlow] = useState(true);
  const [roughness, setRoughness] = useState(0.22);

  useEffect(() => {
    let active = true;
    fetch('/api/build-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active) setBuildInfo(data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingInfo(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleDirectDownload = async () => {
    if (downloadState === 'fetching' || downloadState === 'downloading') return;
    setDownloadState('fetching');
    setDownloadMsg('Preparing latest compiled APK...');
    try {
      const res = await fetch('/api/download-latest-apk', { cache: 'no-store' });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(text || 'Build server unavailable');
      }
      setDownloadState('downloading');
      setDownloadMsg('Streaming RoModel-latest.apk...');

      const blob = await res.blob();
      const cd = res.headers.get('Content-Disposition') || '';
      const match = cd.match(/filename="([^"]+)"/);
      const filename = match ? match[1] : 'RoModel-latest.apk';

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);

      setDownloadState('done');
      setDownloadMsg(`Downloaded ${filename}`);
      setTimeout(() => {
        setDownloadState('idle');
        setDownloadMsg('');
      }, 4500);
    } catch (err) {
      setDownloadState('error');
      setDownloadMsg(err.message || 'Could not download latest build.');
      setTimeout(() => {
        setDownloadState('idle');
        setDownloadMsg('');
      }, 5000);
    }
  };

  return (
    <div className="min-h-screen bg-studio-bg text-slate-100 relative overflow-x-hidden">
      {/* Subtle Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-[520px] h-[520px] rounded-full bg-studio-amber/10 blur-[140px]" />
        <div className="absolute top-1/3 -right-32 w-[460px] h-[460px] rounded-full bg-studio-cyan/10 blur-[140px]" />
      </div>

      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-50 border-b border-studio-border/80 bg-studio-bg/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-studio-amber to-orange-600 flex items-center justify-center shadow-lg shadow-studio-amber/25">
              <Box className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-display font-bold text-lg tracking-tight text-white">
                RoModel
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-mono px-2 py-0.5 rounded bg-studio-elevated text-studio-cyan border border-studio-border">
                FILAMENT PBR
              </span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-slate-300">
            <a href="#viewport" className="hover:text-white transition-colors">
              Live Viewport
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#architecture" className="hover:text-white transition-colors">
              Architecture
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              FAQ
            </a>
          </nav>

          <button
            onClick={handleDirectDownload}
            disabled={downloadState === 'fetching' || downloadState === 'downloading'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-studio-amber hover:bg-studio-amberGlow text-white font-semibold text-sm transition-all shadow-lg shadow-studio-amber/20 disabled:opacity-60"
          >
            {downloadState === 'fetching' || downloadState === 'downloading' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Download APK</span>
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section id="viewport" className="relative studio-grid-bg border-b border-studio-border/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Copy & Direct Download CTA */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-studio-surface border border-studio-border text-xs font-mono text-slate-300">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {loadingInfo
                ? 'Checking latest automated build...'
                : buildInfo?.available
                ? `Latest Build #${buildInfo.buildNumber} • ${buildInfo.shortSha} • ${timeAgo(buildInfo.updatedAt)}`
                : 'Android 3D Studio • Vulkan & OpenGL ES'}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white leading-[1.06]">
              Desktop-Class <span className="text-studio-amber">3D Modeling</span> &amp; PBR
              Studio for Android.
            </h1>

            <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
              Model, sculpt, rig R6/R15 characters, light scenes with real-time Google Filament
              1.69.5 PBR shadows, and export directly to Blender or Roblox Studio — all in a
              landscape-first Material You workspace.
            </p>

            {/* Primary Blender-Style Download Card */}
            <div className="glass-card rounded-2xl p-5 max-w-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <button
                  onClick={handleDirectDownload}
                  disabled={downloadState === 'fetching' || downloadState === 'downloading'}
                  className="flex-1 inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-studio-amber to-orange-500 hover:from-studio-amberGlow hover:to-studio-amber text-white font-display font-bold text-base shadow-xl shadow-studio-amber/25 transition-all active:scale-[0.99] disabled:opacity-70"
                >
                  {downloadState === 'fetching' || downloadState === 'downloading' ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : downloadState === 'done' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <Download className="w-5 h-5" />
                  )}
                  <span>
                    {downloadState === 'fetching'
                      ? 'Fetching Latest Build...'
                      : downloadState === 'downloading'
                      ? 'Downloading APK...'
                      : downloadState === 'done'
                      ? 'Download Started!'
                      : 'Download RoModel APK'}
                  </span>
                </button>
              </div>

              {downloadMsg && (
                <p
                  className={`text-xs font-mono ${
                    downloadState === 'error' ? 'text-rose-400' : 'text-studio-cyan'
                  }`}
                >
                  {downloadMsg}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-400 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <Smartphone className="w-3.5 h-3.5 text-studio-cyan" />
                  {buildInfo?.minAndroid || 'Android 8.0+'}
                </span>
                <span>•</span>
                <span>{buildInfo?.sizeFormatted || 'Universal APK'}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Direct Build Download
                </span>
              </div>
            </div>
          </div>

          {/* Right Interactive 3D Viewport Showcase */}
          <div className="lg:col-span-6">
            <div className="glass-card rounded-2xl overflow-hidden shadow-2xl shadow-black/50">
              {/* Viewport Top Bar */}
              <div className="px-4 py-2.5 border-b border-studio-border bg-studio-bg/70 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-studio-amber" />
                  <span>Viewport • Interactive PBR Preview</span>
                </div>
                <span className="text-slate-400">Drag to Orbit</span>
              </div>

              {/* 3D Canvas */}
              <div className="h-[340px] sm:h-[400px] bg-gradient-to-b from-[#11151E] to-[#0B0D12] relative">
                <StudioViewport3D
                  toneMapping={toneMapping}
                  wireframe={wireframe}
                  bloomGlow={bloomGlow}
                  roughness={roughness}
                />
                <div className="pointer-events-none absolute bottom-3 left-3 px-2.5 py-1 rounded bg-black/55 border border-white/10 text-[11px] font-mono text-slate-300">
                  Tone: {toneMapping} • Roughness: {roughness.toFixed(2)} •{' '}
                  {wireframe ? 'Wireframe' : 'PBR Shaded'}
                </div>
              </div>

              {/* Live Post-Processing Controls */}
              <div className="p-4 border-t border-studio-border bg-studio-surface/90 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-studio-amber mr-1" />
                  {['ACES', 'AgX', 'Filmic', 'Linear'].map((tm) => (
                    <button
                      key={tm}
                      onClick={() => setToneMapping(tm)}
                      className={`px-2.5 py-1 rounded font-mono transition-colors ${
                        toneMapping === tm
                          ? 'bg-studio-amber text-white font-semibold'
                          : 'bg-studio-elevated text-slate-300 hover:text-white'
                      }`}
                    >
                      {tm}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setWireframe((w) => !w)}
                    className={`px-2.5 py-1 rounded font-mono border transition-colors ${
                      wireframe
                        ? 'border-studio-cyan bg-studio-cyan/15 text-studio-cyan'
                        : 'border-studio-border bg-studio-elevated text-slate-300'
                    }`}
                  >
                    Wireframe
                  </button>
                  <button
                    onClick={() => setBloomGlow((b) => !b)}
                    className={`px-2.5 py-1 rounded font-mono border transition-colors ${
                      bloomGlow
                        ? 'border-studio-amber bg-studio-amber/15 text-studio-amberGlow'
                        : 'border-studio-border bg-studio-elevated text-slate-300'
                    }`}
                  >
                    Studio Glow
                  </button>
                  <input
                    type="range"
                    min="0.05"
                    max="0.9"
                    step="0.05"
                    value={roughness}
                    onChange={(e) => setRoughness(parseFloat(e.target.value))}
                    aria-label="Material roughness"
                    className="w-20 accent-[#EA7600]"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Feature Showcase */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 py-20">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-mono uppercase tracking-widest text-studio-amber mb-2">
            Engineered for Mobile Creators
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Everything you expect from a desktop 3D suite — in your pocket.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className={`glass-card rounded-2xl p-6 transition-all duration-200 ${f.span}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-studio-elevated border border-studio-border flex items-center justify-center text-studio-amber">
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-studio-bg border border-studio-border text-studio-cyan">
                    {f.badge}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{f.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Architecture Spec Strip */}
      <section
        id="architecture"
        className="border-y border-studio-border bg-studio-surface/60 py-14"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {SPECS.map((s) => (
              <div key={s.label} className="space-y-1">
                <p className="text-xs font-mono uppercase tracking-wider text-studio-amber">
                  {s.label}
                </p>
                <p className="font-mono text-sm text-slate-100">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="max-w-3xl mx-auto px-4 sm:px-6 py-20">
        <h2 className="font-display text-3xl font-bold text-white tracking-tight text-center mb-10">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="glass-card rounded-xl overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left"
                >
                  <span className="font-semibold text-white text-sm sm:text-base">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180 text-studio-amber' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-300 leading-relaxed border-t border-studio-border/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-studio-border py-10 text-center text-xs text-slate-400 font-mono">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-studio-amber" />
            <span className="text-slate-200 font-semibold">RoModel Studio</span>
            <span>• LogosForge Studios</span>
          </div>
          <p>© {new Date().getFullYear()} RoModel. All Rights Reserved.</p>
        </div>
      </footer>
    </div>
  );
}
