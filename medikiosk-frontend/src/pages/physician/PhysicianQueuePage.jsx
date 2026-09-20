import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, RefreshCw, Layers } from 'lucide-react';
import PhysicianLayout from '../../components/physician/PhysicianLayout';
import QueueFilters from '../../components/physician/QueueFilters';
import QueueTable from '../../components/physician/QueueTable';
import { usePhysicianAuth } from '../../context/PhysicianAuthContext';
import { getPhysicianQueue, getDepartments } from '../../services/physicianService';

const PhysicianQueuePage = () => {
  const navigate = useNavigate();
  const { physician, logout } = usePhysicianAuth();

  // Initial department: physician's assigned department if specific, otherwise "all"
  const initialDepartment = physician?.department && physician.department !== 'all' ? physician.department : 'all';

  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState(initialDepartment);
  const [selectedStatus, setSelectedStatus] = useState('completed');

  const [queue, setQueue] = useState([]);
  const [isLoadingQueue, setIsLoadingQueue] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Fetch departments list once on mount
  useEffect(() => {
    let isMounted = true;
    getDepartments()
      .then((data) => {
        if (isMounted && data && Array.isArray(data.departments)) {
          setDepartments(data.departments);
        }
      })
      .catch((err) => {
        console.warn('Failed to load departments list for filter dropdown:', err);
        // Graceful fallback: non-blocking, defaults to "All Departments" option only
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch queue data whenever selectedDepartment or selectedStatus changes
  const fetchQueue = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoadingQueue(true);
    }
    setError(null);

    try {
      const data = await getPhysicianQueue(selectedDepartment, selectedStatus);
      if (data && Array.isArray(data.queue)) {
        setQueue(data.queue);
      } else {
        setQueue([]);
      }
    } catch (err) {
      console.error('Queue fetch error:', err);
      if (err.status === 403 || err.code === 'FORBIDDEN_NOT_PHYSICIAN') {
        // Clear stale/invalid session and redirect to login immediately
        logout();
        navigate('/physician/login', { replace: true });
        return;
      }
      setError(err.message || 'Failed to retrieve patient queue. Please try again.');
    } finally {
      setIsLoadingQueue(false);
      setIsRefreshing(false);
    }
  }, [selectedDepartment, selectedStatus, logout, navigate]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  const handleRowClick = (visitId) => {
    navigate(`/physician/visit/${visitId}`);
  };

  return (
    <PhysicianLayout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.18 }}
        className="space-y-4"
      >
        {/* Page Title & Queue Summary Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h1 className="text-xl font-bold text-ink tracking-tight flex items-center space-x-2">
              <Layers className="w-5 h-5 text-primary" />
              <span>OPD Patient Triage Queue</span>
            </h1>
            <p className="text-xs text-ink-muted">
              Select a patient row to review AI-generated clinical summary, history, and document record.
            </p>
          </div>

          <div className="text-xs text-ink-muted flex items-center space-x-2 self-start sm:self-auto">
            <span className="font-semibold text-ink">{queue.length}</span>
            <span>visits listed</span>
          </div>
        </div>

        {/* Error Alert Banner */}
        {error && (
          <div className="p-3.5 rounded-xl bg-alert-bg border border-alert/30 text-alert flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2 font-medium">
              <AlertCircle className="w-4 h-4 text-alert shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={() => fetchQueue(true)}
              className="inline-flex items-center space-x-1 font-semibold underline hover:text-alert/80 cursor-pointer ml-3"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Filter Controls */}
        <QueueFilters
          departments={departments}
          selectedDepartment={selectedDepartment}
          onSelectDepartment={setSelectedDepartment}
          selectedStatus={selectedStatus}
          onSelectStatus={setSelectedStatus}
          isRefreshing={isRefreshing}
          onRefresh={() => fetchQueue(true)}
        />

        {/* Queue Data Table */}
        <QueueTable
          queue={queue}
          onRowClick={handleRowClick}
          isLoading={isLoadingQueue}
        />
      </motion.div>
    </PhysicianLayout>
  );
};

export default PhysicianQueuePage;
