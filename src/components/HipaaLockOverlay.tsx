import { Lock, ShieldCheck, Unlock } from 'lucide-react';
import { UI_TEXT } from '../clinical/i18n';
import { Language } from '../clinical/types';
import { AnkhSanctuarySeal, EgyptianFrieze } from './EgyptianMotifs';

interface HipaaLockOverlayProps {
  lang: Language;
  isLocked: boolean;
  onUnlock: () => void;
  actorLabel: string;
}

export function HipaaLockOverlay({
  lang,
  isLocked,
  onUnlock,
  actorLabel,
}: HipaaLockOverlayProps) {
  if (!isLocked) return null;
  const copy = UI_TEXT[lang];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hipaa-lock-title"
      className="fixed inset-0 z-50 bg-[#14171D]/94 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <div className="max-w-md w-full bg-[#FBF8F1] dark:bg-[#161A22] border border-[#C5933A] dark:border-[#D4A24C] rounded-xl overflow-hidden shadow-2xl">
        <EgyptianFrieze />
        <div className="p-8 space-y-6">
          <div className="flex items-center gap-3.5">
            <AnkhSanctuarySeal size={40} className="shrink-0" />
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A6220] dark:text-[#E8C078]">
                <Lock className="w-3 h-3" />
                <span>Seneb Sanctuary Seal</span>
              </div>
              <h2 id="hipaa-lock-title" className="text-xl font-semibold text-[#1C1917] dark:text-[#F4EFE4] mt-0.5">
                {copy.lockTitle}
              </h2>
            </div>
          </div>

          <p className="text-sm text-[#44403C] dark:text-[#D5CEC0] leading-relaxed">{copy.lockBody}</p>

          <div className="bg-[#F4EDE0] dark:bg-[#1E232D] border border-[#DFD2B8] dark:border-[#34373D] rounded-lg p-4 space-y-2 text-xs text-[#57534E] dark:text-[#A9A192]">
            <div className="flex items-center justify-between gap-3">
              <span>{copy.activeProfile}</span>
              <span className="font-semibold text-[#1C1917] dark:text-[#F4EFE4] text-end">{actorLabel}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span>{copy.encryptionStd}</span>
              <span className="font-mono text-[#0E5A58] dark:text-[#4CD4C5] font-medium" dir="ltr">
                AES-256 / TLS 1.3
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onUnlock}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0E5A58] hover:bg-[#094240] border border-[#C5933A]/60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Unlock className="w-4 h-4" />
            {copy.resumeSession}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-[#57534E] dark:text-[#A9A192]">
            <ShieldCheck className="w-4 h-4 text-[#0E5A58] dark:text-[#4CD4C5] shrink-0" />
            <span>{copy.auditNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
