import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import FilmePage from "./pages/FilmePage.jsx";
import FilmDetaliuPage from "./pages/FilmDetaliuPage.jsx";
import StatisticiPage from "./pages/StatisticiPage.jsx";
import DesprePage from "./pages/DesprePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Harta rutelor. Layout înconjoară fiecare pagină.
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/despre" element={<DesprePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Private: doar pentru utilizatori autentificati */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<FilmePage />} />
          <Route path="/filme/:id" element={<FilmDetaliuPage />} />
          <Route path="/statistici" element={<StatisticiPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
