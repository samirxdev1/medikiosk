import React from 'react';
import { useVisit } from '../../context/VisitContext';
import { useTranslation } from 'react-i18next';
import { Building2 } from 'lucide-react';

const HospitalHeader = () => {
  const { department, visitId } = useVisit();
  const { t } = useTranslation();
  
  const hospitalName = import.meta.env.VITE_HOSPITAL_NAME || 'Hospital';

  if (!visitId || !department) {
    return null;
  }

  // Use translation for department name if available
  const deptName = t('departments.' + department, department);

  return (
    <div className="absolute top-0 left-0 w-full bg-surface border-b border-border shadow-sm py-3 px-6 flex items-center justify-center gap-3 z-50">
      <Building2 className="w-5 h-5 text-primary" />
      <p className="text-body font-medium text-ink">
        {t('header.checkingInAt', 'You are checking in at')} <span className="font-semibold text-primary">{hospitalName}</span>, <span className="font-semibold">{deptName}</span>
      </p>
    </div>
  );
};

export default HospitalHeader;
