import { ArrowCounterClockwise, CaretDown } from "@phosphor-icons/react";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { categoryStyle } from "../categories";
import { ICON_LIBRARY } from "../iconLibrary";
import { focusSelected, handleOptionKeys, usePopover } from "../popover/usePopover";

const COLUMNS = 7;

type Option = { name: string | null; label: string };
const DEFAULT_OPTION: Option = { name: null, label: "Ícone padrão" };
const OPTIONS: Option[] = [
  DEFAULT_OPTION,
  ...Object.entries(ICON_LIBRARY).map(([name, { label }]) => ({ name, label })),
];

/**
 * Select customizado de ícone da categoria: o botão mostra o ícone atual e
 * abre um painel flutuante com os ícones em grade. `null` = ícone padrão.
 * Teclado: setas navegam na grade, Enter/Espaço escolhe, Esc fecha.
 */
export function IconPicker({
  value,
  onChange,
  slug,
  color,
}: {
  value: string | null;
  onChange: (icon: string | null) => void;
  /** slug da categoria (ícone e cor padrão) */
  slug?: string;
  /** cor escolhida (chave da paleta), para pré-visualizar */
  color?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<Option | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const close = (focusTrigger = true) => {
    setOpen(false);
    setHovered(null);
    if (focusTrigger) triggerRef.current?.focus();
  };
  const { rootRef, triggerRef, placement } = usePopover(open, () => close(false), { width: 324, height: 340 });

  const base = categoryStyle({ slug: slug ?? "", icon: null, color });
  const current = categoryStyle({ slug: slug ?? "", icon: value, color });
  const CurrentIcon = current.icon;
  const DefaultIcon = base.icon;
  const colors = { "--cat": base.color, "--cat-bg": base.bg } as CSSProperties;
  const selectedOption = OPTIONS.find((o) => o.name === value) ?? DEFAULT_OPTION;
  const preview = hovered ?? selectedOption;

  useEffect(() => {
    if (open) focusSelected(gridRef.current);
  }, [open]);

  const choose = (name: string | null) => {
    onChange(name);
    close();
  };

  return (
    <div ref={rootRef} className="icon-select" style={colors}>
      <button
        ref={triggerRef}
        type="button"
        className="icon-select__trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`Ícone: ${selectedOption.label}`}
        title={`Ícone: ${selectedOption.label}`}
        onClick={() => (open ? close() : setOpen(true))}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="icon-select__current" aria-hidden="true">
          <CurrentIcon size={20} weight="duotone" />
        </span>
        <CaretDown size={14} weight="bold" className="icon-select__caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="popover icon-select__pop" data-up={placement.up || undefined} data-right={placement.right || undefined}>
          <div className="icon-select__head">
            <span className="field__label">Ícone</span>
            <span className="icon-select__hint">{preview.label}</span>
          </div>
          <div
            ref={gridRef}
            id={listId}
            className="icon-select__grid"
            role="listbox"
            aria-label="Ícone da categoria"
            style={{ gridTemplateColumns: `repeat(${COLUMNS}, 1fr)` }}
            onKeyDown={(event) => handleOptionKeys(event, gridRef.current, COLUMNS, close)}
            onPointerLeave={() => setHovered(null)}
          >
            {OPTIONS.map((option) => {
              const OptionIcon = (option.name && ICON_LIBRARY[option.name]?.icon) || DefaultIcon;
              const isDefault = option.name === null;
              return (
                <button
                  key={option.name ?? "__default"}
                  type="button"
                  role="option"
                  aria-selected={value === option.name}
                  className="icon-select__option"
                  title={option.label}
                  onClick={() => choose(option.name)}
                  onPointerEnter={() => setHovered(option)}
                  onFocus={() => setHovered(option)}
                >
                  {isDefault ? (
                    <span className="icon-select__default">
                      <OptionIcon size={18} weight="duotone" />
                      <ArrowCounterClockwise size={10} weight="bold" className="icon-select__badge" />
                    </span>
                  ) : (
                    <OptionIcon size={20} weight="duotone" />
                  )}
                  <span className="visually-hidden">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
