import { Navigate, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

// Inconjoara rutele private; trimite la /login si retine pagina ceruta
export default function ProtectedRoute() {
  const { user, verificare } = useAuth();
  const location = useLocation();
  // Retransmite contextul din Layout (textul din cautare) paginilor private
  const context = useOutletContext();

  if (verificare) return <p className="info">Se verifică sesiunea...</p>;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet context={context} />;
}
