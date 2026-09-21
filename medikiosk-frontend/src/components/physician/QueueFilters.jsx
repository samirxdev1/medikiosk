import React from 'react';
import { Filter, CheckCircle2, Clock, ListFilter, RefreshCw } from 'lucide-react';

const QueueFilters = ({
  departments = [],
  selectedDepartment,
  onSelectDepartment,
  selectedStatus,
  onSelectStatus,
  isRefreshing,
  onRefresh,
}) => {
  const statusOptions = [
    { value: 'completed', label: 'Completed', icon: CheckCircle2 },
    { value: 'in-progress', label: 'In Progress', icon: Clock },
    { value: 'all', label: 'All Statuses', icon: ListFilter },
  ];

  return (
    <div className="bg-surface border border-border rounded-xl p-4 shadow-card mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Left: Department Filter & Status Segmented Control */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
        {/* Department Select Dropdown */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <label htmlFor="dept-select" className="text-xs font-semibold text-ink flex items-center space-x-1 shrink-0">
            <Filter className="w-3.5 h-3.5 text-primary" />
            <span>Department:</span>
          </label>
          <select
            id="dept-select"
            value={selectedDepartment}
            onChange={(e) => onSelectDepartment(e.target.value)}
            className="text-xs font-medium bg-base border border-border text-ink rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors cursor-pointer w-full sm:w-64"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => {
              const deptNameLabel =
                typeof dept.name === 'object' && dept.name !== null
                  ? dept.name.en || Object.values(dept.name)[0] || dept.code
                  : (dept.name || dept.code);
              return (
                <option key={dept.code} value={dept.code}>
                  {deptNameLabel} {dept.isAyush ? '(AYUSH)' : ''}
                </option>
              );
            })}
          </select>
        </div>

        {/* Status Segmented Control */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <span className="text-xs font-semibold text-ink shrink-0">Status:</span>
          <div className="inline-flex bg-base p-1 rounded-lg border border-border w-full sm:w-auto">
            {statusOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = selectedStatus === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelectStatus(opt.value)}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center space-x-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-surface text-primary font-semibold shadow-sm border border-border/50'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-primary' : 'text-ink-muted'}`} />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Manual Refresh Action Button */}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink bg-base border border-border rounded-lg hover:border-border/80 transition-colors cursor-pointer disabled:opacity-50 shrink-0 self-end md:self-auto"
          title="Refresh Queue Data"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-primary' : ''}`} />
          <span>Refresh</span>
        </button>
      )}
    </div>
  );
};

export default QueueFilters;
