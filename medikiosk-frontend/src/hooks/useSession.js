import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePatient } from '../context/PatientContext';
import { useVisit } from '../context/VisitContext';
import { logoutApi } from '../services/authService';

export const useSession = () => {
  const navigate = useNavigate();
  const { logout: authLogout, isAuthenticated, token } = useAuth();
  const { patient, clearPatient } = usePatient();
  const { visitId, department, clearVisit } = useVisit();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const endSession = async (options = { skipApi: false }) => {
    setLoggingOut(true);
    try {
      if (token && !options.skipApi) {
        await logoutApi().catch(() => {});
      }
    } catch {
      // Best-effort logout; don't block
    } finally {
      authLogout();
      clearPatient();
      clearVisit();
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('patient');
      sessionStorage.removeItem('visitId');
      sessionStorage.removeItem('department');
      setLoggingOut(false);
      setShowLogoutConfirm(false);
      navigate('/');
    }
  };

  const completeJourney = (callback, delayMs = 4000, options = { skipApi: false }) => {
    if (callback) callback();
    const timer = setTimeout(() => {
      endSession(options);
    }, delayMs);
    return () => clearTimeout(timer);
  };

  return {
    isAuthenticated,
    patient,
    visitId,
    department,
    showLogoutConfirm,
    setShowLogoutConfirm,
    loggingOut,
    endSession,
    completeJourney,
  };
};

export default useSession;
