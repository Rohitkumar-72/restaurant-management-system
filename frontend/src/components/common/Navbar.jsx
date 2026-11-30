import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, Menu, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useCustomerAuth } from '../../context/CustomerAuthContext.jsx';

const links = [
  { label: 'Home', to: '/' },
  { label: 'Menu', to: '/menu' },
  { label: 'About', to: '/#about' },
  { label: 'Contact', to: '/#contact' },
];

function Navbar() {
  const [open, setOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const navigate = useNavigate();
  const { itemCount } = useCart();
  const { customer, loading: customerLoading, logout } = useCustomerAuth();

  const closeMenu = () => setOpen(false);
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
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="navbar-inner">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="Sapphire Vista home">
          <span className="brand-mark" aria-hidden="true">SV</span>
          <span className="brand-name">Sapphire <b>Vista</b></span>
        </Link>

        <nav className="desktop-nav" aria-label="Primary navigation">
          {links.map((link) => (
            <NavLink
              key={link.label}
              to={link.to}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              {link.label}
            </NavLink>
          ))}
          {!customerLoading && (
            customer
              ? <button className="nav-link customer-nav-logout" type="button" onClick={logoutCustomer}><LogOut size={15} /> Sign out</button>
              : <NavLink to="/login" className="nav-link">Sign in</NavLink>
          )}
        </nav>

        <div className="navbar-actions">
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
          <Link className="icon-button cart-button" to="/cart" aria-label={`Open cart with ${itemCount} items`}>
            <ShoppingBag size={19} strokeWidth={1.7} />
            {itemCount > 0 && <span className="cart-count">{itemCount}</span>}
          </Link>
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
          {links.map((link) => (
            <NavLink key={link.label} to={link.to} onClick={closeMenu} className="mobile-nav-link">
              {link.label}
            </NavLink>
          ))}
          {customer
            ? <button type="button" className="mobile-nav-link customer-nav-logout" onClick={logoutCustomer}>Sign out</button>
            : <Link to="/login" onClick={closeMenu} className="mobile-nav-link">Sign in</Link>}
        </motion.nav>
      )}
      {logoutError && <p className="customer-nav-error" role="alert">{logoutError}</p>}
    </motion.header>
  );
}

export default Navbar;