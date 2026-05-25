import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Plan from './pages/Plan';
import Report from './pages/Report';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/plan" element={<Plan />} />
      <Route path="/report/:id" element={<Report />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
