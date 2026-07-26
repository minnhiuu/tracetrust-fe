import { Navigate, useRoutes } from 'react-router-dom';
import DashboardScreen from '../screens/DashboardScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';

export const AppRoutes = () => {
  const element = useRoutes([
    {
      path: '/login',
      element: <LoginScreen />,
    },
    {
      path: '/register',
      element: <RegisterScreen />,
    },
    {
      path: '/',
      element: <DashboardScreen />,
    },
    {
      path: '*',
      element: <Navigate to="/" replace />,
    },
  ]);

  return element;
};

export default AppRoutes;
