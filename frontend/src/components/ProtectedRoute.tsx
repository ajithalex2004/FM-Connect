import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

interface ProtectedRouteProps {
    allowedRoles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
    const { user, isAuthenticated, loading } = useAuth();

    // If auth is still loading, show spinner
    if (loading) return <LoadingSpinner message="Verifying access..." />;

    // If not authenticated, redirect to login
    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    // If roles are specified and user role is not in the list, redirect to unauthorized (or home)
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        // You might want a dedicated /unauthorized page
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
