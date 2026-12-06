import { Moon, SignOut, Sun } from "@phosphor-icons/react";
import { NavLink } from "react-router";
import { useAuth } from "../auth/useAuth";
import { useTheme } from "../theme/ThemeContext";
import { navItemsFor } from "./nav";

// Substitui a sidebar no mobile: barra inferior flutuante com vidro.
export function MobileNav() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <nav className="mobile-nav glass no-print" aria-label="Navegação principal">
      {navItemsFor(user?.role, "mobile").map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          aria-label={label}
          title={label}
          className={({ isActive }) => (isActive ? "is-active" : "")}
        >
          {({ isActive }) => <Icon size={22} weight={isActive ? "duotone" : "regular"} />}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Modo claro" : "Modo noite"}
        title={theme === "dark" ? "Modo claro" : "Modo noite"}
      >
        {theme === "dark" ? <Sun size={22} /> : <Moon size={22} />}
      </button>
      <button type="button" onClick={() => logout()} aria-label="Sair" title="Sair">
        <SignOut size={22} />
      </button>
    </nav>
  );
}
