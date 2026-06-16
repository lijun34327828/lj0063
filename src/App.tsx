import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import FlightMap from '@/pages/FlightMap';
import ScheduleBoard from '@/pages/ScheduleBoard';
import DispatchCenter from '@/pages/DispatchCenter';
import FleetManagement from '@/pages/FleetManagement';
import CrewManagement from '@/pages/CrewManagement';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="map" element={<FlightMap />} />
          <Route path="dispatch" element={<DispatchCenter />} />
          <Route path="schedule" element={<ScheduleBoard />} />
          <Route path="fleet" element={<FleetManagement />} />
          <Route path="crew" element={<CrewManagement />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Router>
  );
}
