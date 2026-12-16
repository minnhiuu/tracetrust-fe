import { BrowserRouter } from 'react-router-dom';
import NotificationHost from './components/ui/NotificationHost';
import AppRoutes from './routes';
import './App.css';

const App = () => {
  return (
    <BrowserRouter>
      <NotificationHost />
      <AppRoutes />
    </BrowserRouter>
  );
};

export default App;
