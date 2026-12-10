import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, useParams } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { ProposalModule } from './components/ProposalModule'
import { CheckInPage } from './components/CheckInPage'
import { VehicleCheckInPage } from './components/VehicleCheckInPage'

// Force PWA Service Worker to check for updates and reload once when a new version takes control
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const checkSwUpdate = () => {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((reg) => {
        reg.update().catch(() => {});
      });
    }).catch(() => {});
  };

  window.addEventListener('load', checkSwUpdate);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') checkSwUpdate();
  });
}

// Wrapper to extract vehicleId from URL params
function VehicleCheckInWrapper() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  if (!vehicleId) return null;
  return <VehicleCheckInPage vehicleId={vehicleId} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<App />} />
        <Route path="/propuesta" element={<ProposalModule />} />
        <Route path="/fichar" element={<CheckInPage />} />
        <Route path="/fichar-manual" element={<App />} />
        <Route path="/checkin" element={<CheckInPage />} />
        <Route path="/checkin/:vehicleId" element={<VehicleCheckInWrapper />} />
        <Route path="/presentacion-mesa-tecnica" element={<App />} />
        <Route path="/tracking" element={<App />} />
        <Route path="/fuel-request" element={<App />} />
        <Route path="/solicitud-combustible" element={<App />} />
        <Route path="/paginaweb" element={<App />} />
        <Route path="/showcase" element={<App />} />
        <Route path="/web" element={<App />} />
        <Route path="*" element={<App />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
