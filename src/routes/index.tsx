import { Navigate, useRoutes } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import BatchDetailScreen from '../screens/BatchDetailScreen';
import BatchListScreen from '../screens/BatchListScreen';
import BlockchainHistoryScreen from '../screens/BlockchainHistoryScreen';
import CreateBatchScreen from '../screens/CreateBatchScreen';
import DashboardScreen from '../screens/DashboardScreen';
import InspectionRecordScreen from '../screens/InspectionRecordScreen';
import InventoryReceiveScreen from '../screens/InventoryReceiveScreen';
import LoginScreen from '../screens/LoginScreen';
import PublicTraceScreen from '../screens/PublicTraceScreen';
import RecallScreen from '../screens/RecallScreen';
import RetailScreen from '../screens/RetailScreen';
import SlaughterRecordScreen from '../screens/SlaughterRecordScreen';
import TransportTrackingScreen from '../screens/TransportTrackingScreen';

export const AppRoutes = () => {
  const element = useRoutes([
    // Public routes (không cần đăng nhập)
    { path: '/login', element: <LoginScreen /> },
    { path: '/trace', element: <PublicTraceScreen /> },
    { path: '/trace/:id', element: <PublicTraceScreen /> },

    // Protected routes (yêu cầu đăng nhập JWT)
    {
      path: '/',
      element: (
        <ProtectedRoute>
          <DashboardScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/batches',
      element: (
        <ProtectedRoute>
          <BatchListScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/batches/create',
      element: (
        <ProtectedRoute>
          <CreateBatchScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/batches/:id',
      element: (
        <ProtectedRoute>
          <BatchDetailScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/slaughter',
      element: (
        <ProtectedRoute>
          <SlaughterRecordScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/inspection',
      element: (
        <ProtectedRoute>
          <InspectionRecordScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/transport',
      element: (
        <ProtectedRoute>
          <TransportTrackingScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/receive',
      element: (
        <ProtectedRoute>
          <InventoryReceiveScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/retail',
      element: (
        <ProtectedRoute>
          <RetailScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/recall',
      element: (
        <ProtectedRoute>
          <RecallScreen />
        </ProtectedRoute>
      ),
    },
    {
      path: '/history',
      element: (
        <ProtectedRoute>
          <BlockchainHistoryScreen />
        </ProtectedRoute>
      ),
    },
    { path: '*', element: <Navigate to="/" replace /> },
  ]);

  return element;
};

export default AppRoutes;

