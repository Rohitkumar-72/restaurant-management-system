import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Home, Info, LogOut, MapPin, Menu, ShoppingBag, X, UserRound } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useCustomerAuth } from '../../context/CustomerAuthContext.jsx';

const links = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Menu', to: '/menu', icon: BookOpen },
  { label: 'About', to: '/#about', icon: Info },
  { label: 'Contact', to: '/#contact', icon: MapPin },
];

const ICON_FACE_HEIGHT = 38;
const ICON_ROLL_MIDPOINT = -ICON_FACE_HEIGHT;
const ICON_ACTIVE_OFFSET = ICON_ROLL_MIDPOINT * 2;

const isLinkActive = (link, pathname, hash) => {
  if (link.to === '/') {
    return pathname === '/' && hash !== '#about' && hash !== '#contact';
  }
  if (link.to === '/menu') return pathname === '/menu' || pathname.startsWith('/menu/');
  if (link.to === '/#about') return pathname === '/' && hash === '#about';
  if (link.to === '/#contact') return pathname === '/' && hash === '#contact';
  return false;
};

function NavigationLink({ link, active, className, onNavigate, reduceMotion }) {
  const [roll, setRoll] = useState({ key: 0, from: 0, frames: null });
  const Icon = link.icon;

  const startRoll = () => {
    setRoll((current) => ({
      key: current.key + 1,
      from: active ? ICON_ACTIVE_OFFSET : 0,
      frames: active
        ? [ICON_ACTIVE_OFFSET, ICON_ROLL_MIDPOINT, ICON_ACTIVE_OFFSET]
        : [0, ICON_ROLL_MIDPOINT, ICON_ACTIVE_OFFSET],
    }));
    onNavigate?.();
  };

  return (
    <Link
      to={link.to}
      className={`${className}${active ? ' active' : ''}`}
      aria-current={active ? 'page' : undefined}
      aria-label={link.ariaLabel}
      onClick={startRoll}
    >
      <span className="nav-icon-slot" aria-hidden="true">
        <motion.span
          key={roll.key}
          className="nav-icon-reel"
          initial={{ y: roll.key ? roll.from : active ? ICON_ACTIVE_OFFSET : 0 }}
          animate={{
            y: roll.frames && !reduceMotion
              ? roll.frames
              : active
                ? ICON_ACTIVE_OFFSET
                : 0,
          }}
          transition={{
            duration: reduceMotion || !roll.frames ? 0 : 0.72,
            ease: [0.16, 1, 0.3, 1],
          }}
          onAnimationComplete={() => {
            if (roll.frames) {
              setRoll((current) => ({ ...current, frames: null }));
            }
          }}
        >
          <Icon size={17} />
          <Icon size={17} />
          <Icon className="nav-icon-face-active" size={17} />
        </motion.span>
      </span>
      {!link.iconOnly && <span>{link.label}</span>}
    </Link>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const reduceMotion = useReducedMotion();
  const { itemCount } = useCart();
  const { customer, loading: customerLoading, logout } = useCustomerAuth();

  const closeMenu = () => setOpen(false);
  const currentLinks = links.map((link) => ({
    ...link,
    active: isLinkActive(link, pathname, hash),
  }));
  const logoutCustomer = async () => {
    setLogoutError('');
    try {
      await logout();
      closeMenu();
      const tableIdentifier = customer?.table?.identifier;
      const loginPath = tableIdentifier
        ? `/login?table=${encodeURIComponent(tableIdentifier)}&next=${encodeURIComponent(`/menu?table=${tableIdentifier}`)}`
        : '/login';
      navigate(loginPath, { replace: true });
    } catch (error) {
      setLogoutError(error.message || 'Unable to end your customer session.');
    }
  };

  return (
    <motion.header
      className="navbar"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="navbar-inner">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="Sapphire Vista home">
          <span className="brand-mark" aria-hidden="true">SV</span>
          <span className="brand-name">Sapphire <b>Vista</b></span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {currentLinks.map((link) => (
            <NavigationLink
              key={link.label}
              link={link}
              active={link.active}
              className="nav-link"
              reduceMotion={reduceMotion}
            />
          ))}
        </nav>

        <div className="navbar-actions">
          {!customerLoading && (
            customer
              ? <button className="nav-link customer-nav-logout desktop-auth-action" type="button" onClick={logoutCustomer}><LogOut size={16} /> Sign out</button>
              : <NavigationLink
                  link={{ label: 'Sign in', to: '/login', icon: UserRound }}
                  active={false}
                  className="nav-link desktop-auth-action"
                  reduceMotion={reduceMotion}
                />
          )}
          {customer && (
            <button
              className="icon-button customer-mobile-logout"
              type="button"
              onClick={logoutCustomer}
              aria-label="Sign out"
            >
              <LogOut size={18} />
            </button>
          )}
          <span className="cart-slot-wrap">
            <NavigationLink
              link={{
                label: 'Cart',
                to: '/cart',
                icon: ShoppingBag,
                iconOnly: true,
                ariaLabel: `Open cart with ${itemCount} items`,
              }}
              active={pathname === '/cart' || pathname.startsWith('/checkout')}
              className="icon-button cart-button"
              reduceMotion={reduceMotion}
            />
            {itemCount > 0 && <span className="cart-count">{itemCount}</span>}
          </span>
          <button
            className="icon-button menu-button"
            type="button"
            aria-expanded={open}
            aria-controls="mobile-navigation"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            onClick={() => setOpen((current) => !current)}
          >
            {open ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </div>

      {open && (
        <motion.nav
          id="mobile-navigation"
          className="mobile-nav"
          aria-label="Mobile navigation"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {currentLinks.map((link) => (
            <NavigationLink
              key={link.label}
              link={link}
              active={link.active}
              className="mobile-nav-link"
              onNavigate={closeMenu}
              reduceMotion={reduceMotion}
            />
          ))}
          {customer
            ? <button type="button" className="mobile-nav-link customer-nav-logout" onClick={logoutCustomer}>Sign out</button>
            : <NavigationLink
                link={{ label: 'Sign in', to: '/login', icon: UserRound }}
                active={false}
                className="mobile-nav-link"
                onNavigate={closeMenu}
                reduceMotion={reduceMotion}
              />}
        </motion.nav>
      )}
      {logoutError && <p className="customer-nav-error" role="alert">{logoutError}</p>}
    </motion.header>
  );
}

export default Navbar;