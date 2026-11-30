import "./avatar.css";
import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Loader2, RotateCcw, Shuffle, Sparkles, X } from "lucide-react";
import TeenAvatarArt from "./TeenAvatarArt";
import {
  TEEN_ACCENTS,
  TEEN_BROWS,
  TEEN_COLORS,
  TEEN_EYES,
  TEEN_LINES,
  TEEN_MOUTHS,
  TEEN_PATTERNS,
  TEEN_PRESETS,
  TEEN_SHAPES,
  randomTeenAvatar,
  teenAvatarFromSeed,
  type TeenAvatar,
  type TeenOption,
} from "./teenModel";
import Portal from "../common/Portal";
import AvatarArt from "./AvatarArt";
import {
  ACCESSORIES,
  AGES,
  BACKGROUNDS,
  EXPRESSIONS,
  FACIAL_HAIR,
  GLASSES,
  HAIR_COLORS,
  HAIRSTYLES,
  HEADWEAR,
  OUTFIT_COLORS,
  OUTFITS,
  SKIN_TONES,
  agesForRole,
  fitToAge,
  optionsFor,
  presetsForRole,
  randomAvatar,
  type AvatarAge,
  type AvatarConfig,
  type Option,
} from "./avatarModel";

/**
 * Avatar Picker / Customizer: a gallery of ready-made looks plus every trait to tweak
 * (base, age, skin, background, hair & colour, facial hair, glasses, headwear, accessories,
 * outfit & colour, expression), a Randomize button and a live preview.
 */
interface Props {
  open: boolean;
  role: string | null | undefined;
  initial: AvatarConfig | null;
  saving?: boolean;
  onClose: () => void;
  onSave: (config: AvatarConfig) => void;
  /** Teen Mode (students): unlocks the animated cartoon "Teen Pack". */
  teen?: { enabled: boolean; initial: TeenAvatar | null; seed: string; startOnTeen?: boolean; onSave: (config: TeenAvatar) => void };
}

type Tab = "teen" | "presets" | "customize";

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="avp-section">
    <h4 className="avp-section__title">{title}</h4>
    {children}
  </section>
);

const AvatarPicker: React.FC<Props> = ({ open, role, initial, saving, onClose, onSave, teen }) => {
  const teenOn = Boolean(teen?.enabled);
  const startTab = (): Tab => (teenOn && teen?.startOnTeen ? "teen" : initial ? "customize" : "presets");
  const [tab, setTab] = useState<Tab>(startTab);
  const [cfg, setCfg] = useState<AvatarConfig>(() => initial || presetsForRole(role)[0].config);
  const [teenCfg, setTeenCfg] = useState<TeenAvatar>(() => teen?.initial || teenAvatarFromSeed(teen?.seed || ""));
  const ages = agesForRole(role);

  useEffect(() => {
    if (!open) return;
    setCfg(initial ? fitToAge({ ...initial, age: ages.includes(initial.age) ? initial.age : ages[0] }) : presetsForRole(role)[0].config);
    setTeenCfg(teen?.initial || teenAvatarFromSeed(teen?.seed || ""));
    setTab(startTab());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const onTeenTab = tab === "teen" && teenOn;
  const setTeen = (patch: Partial<TeenAvatar>) => setTeenCfg((c) => ({ ...c, ...patch }));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const set = (patch: Partial<AvatarConfig>) => setCfg((c) => fitToAge({ ...c, ...patch }));
  const presets = useMemo(() => presetsForRole(role), [role]);
  const grown = cfg.age === "adult" || cfg.age === "mature";

  /** A row of mini avatars, each showing the current look with one trait changed. */
  const Thumbs = ({ list, field }: { list: Option[]; field: keyof AvatarConfig }) => (
    <div className="avp-thumbs" role="radiogroup">
      {optionsFor(list, cfg.age).map((o) => {
        const selected = cfg[field] === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.label}
            title={o.label}
            onClick={() => set({ [field]: o.id } as Partial<AvatarConfig>)}
            className={`avp-thumb ${selected ? "avp-thumb--on" : ""}`}
          >
            <AvatarArt config={fitToAge({ ...cfg, [field]: o.id } as AvatarConfig)} size={52} />
            <span className="avp-thumb__label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );

  const Swatches = ({ list, field, kind }: { list: (Option & { color?: string; from?: string; to?: string })[]; field: keyof AvatarConfig; kind?: "gradient" }) => (
    <div className="avp-swatches" role="radiogroup">
      {optionsFor(list, cfg.age).map((o) => {
        const selected = cfg[field] === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={o.label}
            title={o.label}
            onClick={() => set({ [field]: o.id } as Partial<AvatarConfig>)}
            className={`avp-swatch ${selected ? "avp-swatch--on" : ""}`}
            style={{ background: kind === "gradient" ? `linear-gradient(135deg, ${o.from}, ${o.to})` : o.color }}
          >
            {selected && <Check className="w-3.5 h-3.5" />}
          </button>
        );
      })}
    </div>
  );

  const Chips = ({ list, field }: { list: Option[]; field: keyof AvatarConfig }) => (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {list.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={cfg[field] === o.id}
          onClick={() => set({ [field]: o.id } as Partial<AvatarConfig>)}
          className={`avp-chip ${cfg[field] === o.id ? "avp-chip--on" : ""}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );

  /** Teen Pack trait row: mini cartoons showing the current character with one trait changed. */
  const TeenThumbs = ({ list, field }: { list: TeenOption[]; field: keyof TeenAvatar }) => (
    <div className="avp-thumbs" role="radiogroup">
      {list.map((o) => {
        const selected = teenCfg[field] === o.id;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={selected} aria-label={o.label} title={o.label} onClick={() => setTeen({ [field]: o.id } as Partial<TeenAvatar>)} className={`avp-thumb teen-hover ${selected ? "avp-thumb--on" : ""}`}>
            <TeenAvatarArt config={{ ...teenCfg, [field]: o.id } as TeenAvatar} size={52} still />
            <span className="avp-thumb__label">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
  const TeenSwatches = ({ field }: { field: "color" | "bg" }) => (
    <div className="avp-swatches" role="radiogroup">
      {TEEN_COLORS.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={teenCfg[field] === o.id} aria-label={o.label} title={o.label} onClick={() => setTeen({ [field]: o.id } as Partial<TeenAvatar>)} className={`avp-swatch ${teenCfg[field] === o.id ? "avp-swatch--on" : ""}`} style={{ background: `linear-gradient(135deg, ${o.base} 55%, ${o.shade} 55%)` }}>
          {teenCfg[field] === o.id && <Check className="w-3.5 h-3.5" />}
        </button>
      ))}
    </div>
  );

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div className="avp-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="avp-title"
              className="avp-dialog"
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.98 }}
              transition={{ duration: 0.2 }}
            >
              <header className="avp-header">
                <h2 id="avp-title" className="avp-title">Choose your avatar</h2>
                <button type="button" className="avp-close" onClick={onClose} aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </header>

              <div className="avp-body">
                {/* Live preview */}
                <aside className="avp-preview">
                  {onTeenTab ? (
                    <div className="avp-preview__art teen-ring teen-hover">
                      <span className="block overflow-hidden rounded-full">
                        <TeenAvatarArt config={teenCfg} size={168} title="Your cartoon avatar preview" />
                      </span>
                    </div>
                  ) : (
                    <motion.div key={JSON.stringify(cfg)} initial={{ scale: 0.96 }} animate={{ scale: 1 }} transition={{ duration: 0.18 }} className="avp-preview__art">
                      <AvatarArt config={cfg} size={168} title="Your avatar preview" />
                    </motion.div>
                  )}
                  {teenOn && (
                    <p className="avp-note text-center mt-3 max-w-[13rem]">
                      {onTeenTab ? "Shown while Teen Mode is on." : "Shown when Teen Mode is off."}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-center gap-2 mt-4">
                    <button type="button" className="btn-secondary !py-2 !px-4 text-sm" onClick={() => (onTeenTab ? setTeenCfg(randomTeenAvatar()) : setCfg(randomAvatar(role)))}>
                      <Shuffle className="w-4 h-4" /> Randomize
                    </button>
                    {initial && !onTeenTab && (
                      <button type="button" className="btn-ghost !py-2 !px-3 text-sm" onClick={() => setCfg(initial)} title="Back to your saved avatar">
                        <RotateCcw className="w-4 h-4" /> Undo changes
                      </button>
                    )}
                  </div>
                </aside>

                <div className="avp-panel">
                  <div role="tablist" aria-label="Avatar options" className="avp-tabs">
                    {((teenOn ? ["teen", "presets", "customize"] : ["presets", "customize"]) as Tab[]).map((t) => (
                      <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`avp-tab ${tab === t ? "avp-tab--on" : ""} ${t === "teen" ? "avp-tab--teen" : ""}`}>
                        {t === "teen" ? (
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" /> Teen Pack
                          </span>
                        ) : t === "presets" ? (
                          "Gallery"
                        ) : (
                          "Customize"
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="avp-scroll">
                    {onTeenTab ? (
                      <>
                        <Section title="Cartoon characters">
                          <div className="avp-gallery" role="radiogroup" aria-label="Cartoon characters">
                            {TEEN_PRESETS.map((p) => {
                              const selected = JSON.stringify(p.config) === JSON.stringify(teenCfg);
                              return (
                                <button key={p.name} type="button" role="radio" aria-checked={selected} onClick={() => setTeenCfg(p.config)} className={`avp-preset teen-hover ${selected ? "avp-preset--on" : ""}`}>
                                  <TeenAvatarArt config={p.config} size={76} title={p.name} still />
                                  <span className="avp-preset__name">{p.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </Section>
                        <Section title="Shape">
                          <TeenThumbs list={TEEN_SHAPES} field="shape" />
                        </Section>
                        <Section title="Colour">
                          <TeenSwatches field="color" />
                        </Section>
                        <Section title="Background">
                          <TeenSwatches field="bg" />
                          <div className="mt-3">
                            <TeenThumbs list={TEEN_PATTERNS} field="pattern" />
                          </div>
                        </Section>
                        <Section title="Eyes">
                          <TeenThumbs list={TEEN_EYES} field="eyes" />
                        </Section>
                        <Section title="Brows">
                          <TeenThumbs list={TEEN_BROWS} field="brows" />
                        </Section>
                        <Section title="Mouth">
                          <TeenThumbs list={TEEN_MOUTHS} field="mouth" />
                        </Section>
                        <Section title="Line colour">
                          <TeenThumbs list={TEEN_LINES} field="lines" />
                        </Section>
                        <Section title="Stickers & extras">
                          <TeenThumbs list={TEEN_ACCENTS} field="accent" />
                        </Section>
                      </>
                    ) : tab === "presets" ? (
                      <div className="avp-gallery" role="radiogroup" aria-label="Ready-made avatars">
                        {presets.map((p) => {
                          const selected = JSON.stringify(p.config) === JSON.stringify(cfg);
                          return (
                            <button
                              key={p.name}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() => setCfg(p.config)}
                              className={`avp-preset ${selected ? "avp-preset--on" : ""}`}
                            >
                              <AvatarArt config={p.config} size={76} title={p.name} />
                              <span className="avp-preset__name">{p.name}</span>
                            </button>
                          );
                        })}
                        <p className="avp-note">Pick one to start, then fine-tune it in Customize.</p>
                      </div>
                    ) : (
                      <>
                        <Section title="Look">
                          <div className="space-y-2.5">
                            <Chips list={[{ id: "male", label: "Male" }, { id: "female", label: "Female" }]} field="base" />
                            <Chips list={AGES.filter((a) => ages.includes(a.id as AvatarAge))} field="age" />
                          </div>
                        </Section>
                        <Section title="Skin tone">
                          <Swatches list={SKIN_TONES} field="skin" />
                        </Section>
                        <Section title="Background">
                          <Swatches list={BACKGROUNDS} field="bg" kind="gradient" />
                        </Section>
                        <Section title="Hairstyle">
                          <Thumbs list={HAIRSTYLES} field="hair" />
                        </Section>
                        <Section title="Hair colour">
                          <Swatches list={HAIR_COLORS} field="hairColor" />
                        </Section>
                        {grown && (
                          <Section title="Beard & mustache">
                            <Thumbs list={FACIAL_HAIR} field="facialHair" />
                          </Section>
                        )}
                        <Section title="Glasses">
                          <Thumbs list={GLASSES} field="glasses" />
                        </Section>
                        <Section title="Headwear">
                          <Thumbs list={HEADWEAR} field="headwear" />
                        </Section>
                        <Section title={grown ? "Accessories" : "Fun extras"}>
                          <Thumbs list={ACCESSORIES} field="accessory" />
                        </Section>
                        <Section title="Outfit">
                          <Thumbs list={OUTFITS} field="outfit" />
                          <div className="mt-3">
                            <Swatches list={OUTFIT_COLORS} field="outfitColor" />
                          </div>
                        </Section>
                        <Section title="Expression">
                          <Chips list={EXPRESSIONS} field="expression" />
                        </Section>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <footer className="avp-footer">
                <button type="button" className="btn-ghost !py-2 !px-4 text-sm" onClick={onClose} disabled={saving}>
                  Cancel
                </button>
                <button type="button" className="btn-primary !py-2 !px-5 text-sm" onClick={() => (onTeenTab ? teen!.onSave(teenCfg) : onSave(cfg))} disabled={saving}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} {onTeenTab ? "Save cartoon avatar" : "Save avatar"}
                </button>
              </footer>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
};

export default AvatarPicker;
