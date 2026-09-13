import React from 'react';

/**
 * KioskLayout wraps patient-facing screens in a centered, single-column landscape kiosk view
 * per DESIGN.md Section 4 layout principles.
 */
const KioskLayout = ({ children, className = '' }) => {
  return (
    <div className="min-h-screen bg-base text-ink flex flex-col justify-between items-center p-6 sm:p-10 md:p-12 relative select-none">
      <div className={`w-full max-w-[760px] mx-auto flex flex-col items-center flex-1 justify-center ${className}`}>
        {children}
      </div>
    </div>
  );
};

export default KioskLayout;
