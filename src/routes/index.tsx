import { Navigate, useRoutes } from 'react-router-dom';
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
    { path: '/login', element: <LoginScreen /> },
    { path: '/', element: <DashboardScreen /> },
    { path: '/batches', element: <BatchListScreen /> },
    { path: '/batches/create', element: <CreateBatchScreen /> },
    { path: '/batches/:id', element: <BatchDetailScreen /> },
    { path: '/slaughter', element: <SlaughterRecordScreen /> },
    { path: '/inspection', element: <InspectionRecordScreen /> },
    { path: '/transport', element: <TransportTrackingScreen /> },
    { path: '/receive', element: <InventoryReceiveScreen /> },
    { path: '/retail', element: <RetailScreen /> },
    { path: '/recall', element: <RecallScreen /> },
    { path: '/trace', element: <PublicTraceScreen /> },
    { path: '/trace/:id', element: <PublicTraceScreen /> },
    { path: '/history', element: <BlockchainHistoryScreen /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ]);

  return element;
};

export default AppRoutes;
