import type React from 'react';
import MainLayout from '../components/layout/MainLayout';
import BatchDetailCard from '../features/batch/components/BatchDetailCard';

export const BatchDetailScreen: React.FC = () => {
  return (
    <MainLayout>
      <BatchDetailCard />
    </MainLayout>
  );
};

export default BatchDetailScreen;
