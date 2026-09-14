import React from 'react';
import HospitalHeader from './HospitalHeader';

/**
 * KioskLayout wraps patient-facing screens in a centered, single-column landscape kiosk view
 * per DESIGN.md Section 4 layout principles.
 */
const KioskLayout = ({ children, className = '' }) => {
  return (
    <div className="min-h-screen bg-base text-ink flex flex-col justify-between items-center p-6 sm:p-10 md:p-12 pt-24 relative select-none">
      <HospitalHeader />
      <div className={`w-full max-w-[760px] mx-auto flex flex-col items-center flex-1 justify-center ${className}`}>
        {children}
      </div>
    </div>
  );
};

export default KioskLayout;
