import { useUserQuery } from '../api/queries/use-user';

export const useUser = () => {
  const { data, isLoading, error, isError } = useUserQuery();

  return {
    user: data?.result || null,
    isAuthenticated: !!data?.result,
    isLoading,
    isError,
    error,
  };
};
export default useUser;
