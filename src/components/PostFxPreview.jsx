import React, { useState } from 'react';
import { Sliders, Sparkles } from 'lucide-react';

const TONE_MAPPERS = {
  ACES: {
    label: 'ACES Filmic',
    filter: 'contrast(1.14) saturate(1.18)',
    desc: 'High-contrast cinema curve with rich highlight roll-off.',
  },
  AgX: {
    label: 'AgX',
    filter: 'contrast(1.06) saturate(1.04) brightness(1.03)',
    desc: 'Modern Blender-standard desaturating highlight preservation.',
  },
  Filmic: {
    label: 'Filmic',
    filter: 'contrast(1.08) saturate(0.95)',
    desc: 'Balanced photographic dynamic range for studio lighting.',
  },
  Linear: {
    label: 'Linear',
    filter: 'contrast(0.95) saturate(0.88)',
    desc: 'Raw linear framebuffer output for technical inspection.',
  },
};

export default function PostFxPreview() {
  const [toneMap, setToneMap] = useState('AgX');
  const [bloom, setBloom] = useState(true);
  const [ssao, setSsao] = useState(true);
  const [vignette, setVignette] = useState(true);
  const [fxaa, setFxaa] = useState(true);

  const activeTone = TONE_MAPPERS[toneMap];

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Controls */}
      <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
        <div className="mb-5 flex items-center gap-2.5">
          <Sliders className="h-5 w-5 text-[#EA7600]" />
          <h3 className="font-display text-lg font-bold text-white">Post-Processing Stack</h3>
        </div>

        <div className="mb-6">
          <p className="mb-2.5 font-mono text-xs uppercase tracking-wider text-slate-400">
            Tone Mapping
          </p>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(TONE_MAPPERS).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setToneMap(key)}
                className={`rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition ${
                  toneMap === key
                    ? 'border-[#EA7600] bg-[#EA7600]/15 text-white'
                    : 'border-[#232938] bg-[#0D0F14]/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
              >
                {TONE_MAPPERS[key].label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-slate-400">{activeTone.desc}</p>
        </div>

        <div className="space-y-2.5">
          <p className="font-mono text-xs uppercase tracking-wider text-slate-400">
            Per-Scene Passes
          </p>
          {[
            { label: 'HDR Bloom', value: bloom, toggle: () => setBloom((v) => !v) },
            { label: 'SSAO (Banding-Free)', value: ssao, toggle: () => setSsao((v) => !v) },
            { label: 'Studio Vignette', value: vignette, toggle: () => setVignette((v) => !v) },
            { label: 'FXAA Anti-Aliasing', value: fxaa, toggle: () => setFxaa((v) => !v) },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.toggle}
              className="flex w-full items-center justify-between rounded-xl border border-[#232938] bg-[#0D0F14]/60 px-4 py-2.5 text-sm transition hover:border-slate-600"
            >
              <span className="text-slate-200">{item.label}</span>
              <span
                className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
                  item.value
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-800 text-slate-500'
                }`}
              >
                {item.value ? 'ON' : 'OFF'}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Preview Stage */}
      <div className="glass-panel relative overflow-hidden rounded-2xl p-6 lg:col-span-7">
        <div
          className="relative flex h-full min-h-[320px] flex-col items-center justify-center overflow-hidden rounded-xl border border-[#232938] bg-gradient-to-br from-[#131824] via-[#0B0E15] to-[#080A0F] transition-all duration-300"
          style={{ filter: activeTone.filter }}
        >
          {/* Ambient studio spheres */}
          <div
            className="relative flex items-center justify-center"
            style={{
              filter: bloom ? 'drop-shadow(0 0 38px rgba(234, 118, 0, 0.55))' : 'none',
            }}
          >
            <div
              className="h-44 w-44 rounded-full border border-white/15 transition-all duration-300"
              style={{
                background:
                  'radial-gradient(circle at 32% 28%, #fff3e0 0%, #EA7600 32%, #1d273b 72%, #07090d 100%)',
                boxShadow: ssao
                  ? 'inset -18px -22px 38px rgba(0,0,0,0.85), 0 28px 36px -10px rgba(0,0,0,0.9)'
                  : 'inset -6px -8px 18px rgba(0,0,0,0.45)',
              }}
            />
            <div
              className="absolute -right-12 -top-6 h-16 w-16 rounded-full border border-cyan-300/30 transition-all duration-300"
              style={{
                background:
                  'radial-gradient(circle at 35% 30%, #e0f2fe 0%, #38BDF8 45%, #0c2340 100%)',
                boxShadow: bloom ? '0 0 28px rgba(56,189,248,0.65)' : 'none',
              }}
            />
          </div>

          {/* Ground contact AO */}
          <div
            className={`mt-6 h-4 w-48 rounded-full bg-black/80 blur-md transition-opacity duration-300 ${
              ssao ? 'opacity-90' : 'opacity-25'
            }`}
          />

          {/* Vignette overlay */}
          {vignette && (
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle, transparent 48%, rgba(0, 0, 0, 0.72) 100%)',
              }}
            />
          )}

          {/* HUD badge */}
          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0D0F14]/80 px-3 py-2 font-mono text-[11px] text-slate-300 backdrop-blur-md">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#EA7600]" />
              {activeTone.label}
            </span>
            <span className="text-slate-400">
              {[
                bloom && 'BLOOM',
                ssao && 'SSAO',
                vignette && 'VIGNETTE',
                fxaa && 'FXAA',
              ]
                .filter(Boolean)
                .join(' • ') || 'RAW PASS'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
