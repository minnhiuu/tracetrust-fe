import type React from 'react';
import MainLayout from '../components/layout/MainLayout';
import BatchListTable from '../features/batch/components/BatchListTable';

export const BatchListScreen: React.FC = () => {
  return (
    <MainLayout>
      <BatchListTable />
    </MainLayout>
  );
};

export default BatchListScreen;
