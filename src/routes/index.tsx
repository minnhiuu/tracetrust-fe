import type React from 'react';
import { Navigate, useRoutes } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import AccountSettingsScreen from '../screens/AccountSettingsScreen';
import BatchDetailScreen from '../screens/BatchDetailScreen';
import BatchListScreen from '../screens/BatchListScreen';
import CreateBatchScreen from '../screens/CreateBatchScreen';
import DashboardScreen from '../screens/DashboardScreen';
import InspectionRecordScreen from '../screens/InspectionRecordScreen';
import InventoryReceiveScreen from '../screens/InventoryReceiveScreen';
import LoginScreen from '../screens/LoginScreen';
import OrganizationRegistrationScreen from '../screens/OrganizationRegistrationScreen';
import PublicTraceScreen from '../screens/PublicTraceScreen';
import RecallScreen from '../screens/RecallScreen';
import RegisterScreen from '../screens/RegisterScreen';
import RetailScreen from '../screens/RetailScreen';
import SlaughterRecordScreen from '../screens/SlaughterRecordScreen';
import SupplyContractScreen from '../screens/SupplyContractScreen';
import TransportTrackingScreen from '../screens/TransportTrackingScreen';

export const AppRoutes = () => {
  const element = useRoutes([
    // Public routes (không cần đăng nhập)
    { path: '/login', element: <LoginScreen /> },
    { path: '/register', element: <RegisterScreen /> },
    { path: '/', element: protectedRoute(<DashboardScreen />, 'dashboard') },
    { path: '/account', element: protectedRoute(<AccountSettingsScreen />, 'account') },
    { path: '/batches', element: protectedRoute(<BatchListScreen />, 'batches') },
    { path: '/batches/create', element: protectedRoute(<CreateBatchScreen />, 'createBatch') },
    { path: '/batches/:id', element: protectedRoute(<BatchDetailScreen />, 'batchDetail') },
    { path: '/slaughter', element: protectedRoute(<SlaughterRecordScreen />, 'slaughter') },
    { path: '/inspection', element: protectedRoute(<InspectionRecordScreen />, 'inspection') },
    { path: '/contracts', element: protectedRoute(<SupplyContractScreen />, 'contracts') },
    { path: '/transport', element: protectedRoute(<TransportTrackingScreen />, 'transport') },
    { path: '/receive', element: protectedRoute(<InventoryReceiveScreen />, 'receive') },
    { path: '/retail', element: protectedRoute(<RetailScreen />, 'retail') },
    { path: '/recall', element: protectedRoute(<RecallScreen />, 'recall') },
    {
      path: '/organization-registrations',
      element: protectedRoute(<OrganizationRegistrationScreen />, 'organizationRegistrations'),
    },
    { path: '/trace', element: <PublicTraceScreen /> },
    { path: '/trace/:id', element: <PublicTraceScreen /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ]);

  return element;
};

function protectedRoute(element: React.ReactElement, feature: Parameters<typeof ProtectedRoute>[0]['feature']) {
  return <ProtectedRoute feature={feature}>{element}</ProtectedRoute>;
}

export default AppRoutes;

