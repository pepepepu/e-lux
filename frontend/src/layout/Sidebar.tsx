import { Moon, SignOut, Sun } from "@phosphor-icons/react";
import { useLayoutEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { useAuth } from "../auth/useAuth";
import { IconButton } from "../components/IconButton";
import { ROLE_LABEL, RoleIcon } from "../components/RoleIcon";
import { DURATION, dur, EASE, gsap } from "../lib/motion";
import { useTheme } from "../theme/ThemeContext";
import { LogoMark } from "./Logo";
import { navItemsFor } from "./nav";
import { SidebarSearch } from "./SidebarSearch";

let lastIndicator: { y: number; height: number } | null = null;

function useNavIndicator() {
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    const nav = navRef.current;
    const indicator = indicatorRef.current;
    if (!nav || !indicator) return;
    const active = nav.querySelector<HTMLElement>(".sidebar__link.is-active");
    if (!active) {
      gsap.to(indicator, { autoAlpha: 0, duration: dur(DURATION.base), ease: EASE.in, overwrite: true });
      return;
    }
    const target = { y: active.offsetTop, height: active.offsetHeight };
    const from = lastIndicator;
    lastIndicator = target;
    if (from && (from.y !== target.y || from.height !== target.height)) {
      gsap.fromTo(
        indicator,
        { ...from, autoAlpha: 1 },
        { ...target, autoAlpha: 1, duration: dur(DURATION.slow), ease: EASE.inOut, overwrite: true },
      );
    } else {
      gsap.set(indicator, { ...target, autoAlpha: 1, overwrite: true });
    }
  }, [pathname]);

  return { navRef, indicatorRef };
}

export function Sidebar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { navRef, indicatorRef } = useNavIndicator();

  return (
    <div className="shell__sidebar-inner">
      <Link to={user?.role === "TEACHER" ? "/teacher" : "/"} className="sidebar__logo">
        <LogoMark />
        e-lux
      </Link>

      {user?.role !== "TEACHER" && <SidebarSearch />}

      <nav ref={navRef} className="sidebar__nav" aria-label="Navegação principal">
        <span ref={indicatorRef} className="sidebar__indicator" aria-hidden="true" />
        {navItemsFor(user?.role, "desktop").map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `sidebar__link${isActive ? " is-active" : ""}`}
          >
            {({ isActive }) => (
              <>
                <Icon size={20} weight={isActive ? "duotone" : "regular"} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        className="sidebar__link sidebar__theme"
        onClick={toggleTheme}
        aria-pressed={theme === "dark"}
      >
        {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        {theme === "dark" ? "Modo claro" : "Modo noite"}
      </button>

      {user && (
        <div className="sidebar__profile">
          <RoleIcon role={user.role} size={20} />
          <div className="sidebar__profile-text">
            <div className="sidebar__profile-name">{user.name}</div>
            <div className="sidebar__profile-role">{ROLE_LABEL[user.role]}</div>
          </div>
          <IconButton label="Sair" size="sm" onClick={() => logout()}>
            <SignOut size={18} />
          </IconButton>
        </div>
      )}
    </div>
  );
}
