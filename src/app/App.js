import AttendanceScreen from './AttendanceScreen';
import { initPwa } from '../services/pwa.service';

initPwa();

export default function App() {
  return <AttendanceScreen />;
}
