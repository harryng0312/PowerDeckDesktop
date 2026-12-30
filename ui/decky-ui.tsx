// Stands in for @decky/ui outside Steam: the controls the panel uses, as plain
// HTML for mouse and touch. Controller handlers are accepted and ignored.
import { CSSProperties, forwardRef, ReactNode } from "react";

export enum GamepadButton {
  OK = 1,
  CANCEL = 2,
  BUMPER_LEFT = 5,
  BUMPER_RIGHT = 6,
  DIR_UP = 9,
  DIR_DOWN = 10,
  DIR_LEFT = 11,
  DIR_RIGHT = 12,
}

export type GamepadEvent = CustomEvent<{ button: number }>;

export const Router: { MainRunningApp?: { appid: string; display_name: string } } = {};

export function PanelSection({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <section className="section">
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export function PanelSectionRow({ children }: { children?: ReactNode }) {
  return <div className="row">{children}</div>;
}

interface FocusableProps {
  children?: ReactNode;
  style?: CSSProperties;
  "flow-children"?: string;
  onActivate?: () => void;
  onCancel?: (evt: GamepadEvent) => void;
  onButtonDown?: (evt: GamepadEvent) => void;
  onSecondaryButton?: (evt: GamepadEvent) => void;
  onSecondaryActionDescription?: ReactNode;
  onOptionsButton?: (evt: GamepadEvent) => void;
  onOptionsActionDescription?: ReactNode;
  onGamepadDirection?: (evt: GamepadEvent) => unknown;
  onGamepadFocus?: () => void;
  onGamepadBlur?: () => void;
  onOKActionDescription?: ReactNode;
  onCancelActionDescription?: ReactNode;
}

export const Focusable = forwardRef<HTMLDivElement, FocusableProps>(({ children, style }, ref) => (
  <div ref={ref} style={style}>
    {children}
  </div>
));

interface SliderFieldProps {
  label?: ReactNode;
  value: number;
  min: number;
  max: number;
  step?: number;
  notchTicksVisible?: boolean;
  bottomSeparator?: "none" | "standard" | "thick";
  disabled?: boolean;
  onChange?: (value: number) => void;
}

export function SliderField({ label, value, min, max, step = 1, disabled, onChange }: SliderFieldProps) {
  return (
    <label className="slider">
      <span>{label}</span>
      <input
        type="range"
        aria-label={String(label)}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange?.(Number(event.target.value))}
      />
    </label>
  );
}

interface ToggleFieldProps {
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  checked: boolean;
  onChange?: (checked: boolean) => void;
}

export function ToggleField({ label, description, checked, disabled, onChange }: ToggleFieldProps) {
  return (
    <label className="toggle">
      <span>
        {label}
        {description && <small>{description}</small>}
      </span>
      <input type="checkbox" checked={checked}
        disabled={disabled} onChange={(event) => onChange?.(event.target.checked)} />
    </label>
  );
}

interface ButtonProps {
  children?: ReactNode;
  disabled?: boolean;
  layout?: "below" | "inline";
  onClick?: () => void;
}

export function ButtonItem({ children, disabled, onClick }: ButtonProps) {
  return (
    <button className="button" disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

export function DialogButton({ children, onClick, style, preferredFocus, ...rest }: ButtonProps & {
  // Where the controller starts in Steam; nothing to do here.
  preferredFocus?: boolean;
  style?: CSSProperties;
  "aria-label"?: string;
  "aria-selected"?: boolean;
}) {
  return (
    <button className="dialog-button" onClick={onClick} style={style} title={rest["aria-label"]} {...rest}>
      {children}
    </button>
  );
}

// Steam's own modules do not exist here.
export function findModuleExport(_filter: (value: any) => boolean): any {
  return undefined;
}
