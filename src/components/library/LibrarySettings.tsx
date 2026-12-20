import { useRef, useState } from 'react';
import { CONTENT_WIDTHS, MAX_PREVIEW_LENGTH, type LibrarySettings as Settings } from '../../lib/librarySettings';
import { Icon } from '../ui/Icon';
import { Popover } from '../ui/Popover';

/** The cog button of the toolbar, and its popover with the display settings. */
export function LibrarySettings({ settings, onChange }: { settings: Settings; onChange: (settings: Settings) => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  // A press on the cog closes the open popover (light dismiss) before the click. The click must not open it again.
  const openAtPress = useRef(false);
  const textRef = useRef<HTMLInputElement>(null);
  const set = (change: Partial<Settings>) => onChange({ ...settings, ...change });

  // Reset disables itself, so the focus goes to the text field.
  const resetText = () => {
    set({ previewText: '' });
    textRef.current?.focus();
  };

  const onCogClick = (cog: HTMLElement, byPointer: boolean) => {
    setAnchor(anchor || (byPointer && openAtPress.current) ? null : cog);
    openAtPress.current = false;
  };

  return (
    <>
      <button
        type="button" className="btn is-toggle" aria-label="Library settings" title="Library settings"
        aria-haspopup="dialog" aria-expanded={!!anchor}
        onPointerDown={() => { openAtPress.current = !!anchor; }}
        onClick={(e) => onCogClick(e.currentTarget, e.detail > 0)}
      >
        <Icon name="cog" />
      </button>
      {anchor && (
        <Popover anchor={anchor} onClose={() => setAnchor(null)} role="dialog" label="Library settings" className="pop-settings">
          <div className="set-row">
            <label htmlFor="lib-preview-text">Preview text</label>
            {/* The popover focuses its first control: keep the field before the Reset button. */}
            <div className="set-line">
              <input
                ref={textRef} id="lib-preview-text" className="text-in" type="text" placeholder="Font name" autoComplete="off" spellCheck={false}
                maxLength={MAX_PREVIEW_LENGTH} aria-describedby="lib-preview-hint"
                value={settings.previewText} onChange={(e) => set({ previewText: e.target.value })}
              />
              <button type="button" className="btn" disabled={!settings.previewText} onClick={resetText}>
                Reset<span className="sr"> preview text</span>
              </button>
            </div>
            <p id="lib-preview-hint" className="set-hint">Leave it empty to show the name of each font.</p>
          </div>
          <div className="set-row">
            <span id="lib-width-label">Content width</span>
            <div className="seg" role="radiogroup" aria-labelledby="lib-width-label">
              {CONTENT_WIDTHS.map(([value, name]) => (
                <label key={value}>
                  <input type="radio" name="lib-width" checked={settings.contentWidth === value} onChange={() => set({ contentWidth: value })} />
                  <span>{name}</span>
                </label>
              ))}
            </div>
          </div>
        </Popover>
      )}
    </>
  );
}
