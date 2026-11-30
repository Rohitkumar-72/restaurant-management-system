import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useCustomerAuth } from '../../context/CustomerAuthContext.jsx';

const normalizeTableIdentifier = (value) =>
  value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function CustomerProtectedRoute() {
  const { customer, loading, sessionError } = useCustomerAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="customer-auth-route-loading" role="status">
        <span />
        <p>Verifying your customer session</p>
      </div>
    );
  }

  if (sessionError) {
    return (
      <div className="customer-auth-route-loading" role="alert">
        <p>{sessionError}</p>
        <button type="button" onClick={() => window.location.reload()}>Retry</button>
      </div>
    );
  }

  const params = new URLSearchParams(location.search);
  const requestedTable = params.get('table');
  const sessionTable = customer?.table?.identifier;
  const tableMismatch = requestedTable
    && normalizeTableIdentifier(requestedTable) !== sessionTable;

  if (!customer || tableMismatch) {
    const loginParams = new URLSearchParams();
    if (requestedTable) loginParams.set('table', requestedTable);
    loginParams.set('next', `${location.pathname}${location.search}`);
    return <Navigate to={`/login?${loginParams.toString()}`} replace />;
  }

  return <Outlet />;
}

export default CustomerProtectedRoute;
