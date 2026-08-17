import type React from 'react';
import MainLayout from '../components/layout/MainLayout';
import CreateBatchForm from '../features/batch/components/CreateBatchForm';

export const CreateBatchScreen: React.FC = () => {
  return (
    <MainLayout>
      <CreateBatchForm />
    </MainLayout>
  );
};

export default CreateBatchScreen;
