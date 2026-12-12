import { Eye, EyeSlash, type Icon } from "@phosphor-icons/react";
import { useId, useState, type InputHTMLAttributes } from "react";
import { IconButton } from "./IconButton";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { label: string; icon?: Icon };

export function PasswordInput({ label, className = "", icon: LeadingIcon, ...props }: Props) {
  const [visible, setVisible] = useState(false);
  const id = useId();

  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>
        {label}
      </label>
      <div className={LeadingIcon ? "input-wrap input-wrap--icon" : "input-wrap"}>
        {LeadingIcon && <LeadingIcon className="input-wrap__icon" size={18} aria-hidden="true" />}
        <input
          id={id}
          className={`input ${className}`}
          type={visible ? "text" : "password"}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          {...props}
        />
        <IconButton
          className="input-wrap__action"
          size="sm"
          label={visible ? "Ocultar senha" : "Mostrar senha"}
          active={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeSlash size={18} /> : <Eye size={18} />}
        </IconButton>
      </div>
    </div>
  );
}
