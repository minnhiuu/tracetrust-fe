import type React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { FeatureId } from '../../auth/access-control';
import {
  canAccessFeature,
  getCurrentUserSession,
  getDefaultPathForSession,
  ROLE_LABELS,
} from '../../auth/access-control';

interface ProtectedRouteProps {
  children: React.ReactElement;
  feature: FeatureId;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, feature }) => {
  const location = useLocation();
  const session = getCurrentUserSession();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!canAccessFeature(session, feature)) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#111827] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center space-y-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-600">
            Không có quyền truy cập
          </p>
          <h1 className="text-2xl font-bold text-[#111827]">Chức năng này không thuộc vai trò của bạn</h1>
          <p className="text-sm text-[#6B7280]">
            Bạn đang đăng nhập bằng {ROLE_LABELS[session.fabricMspId]}. Hệ thống chỉ hiển thị và
            cho phép dùng các nghiệp vụ tương ứng với tổ chức này.
          </p>
          <Navigate to={getDefaultPathForSession(session)} replace />
        </div>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
