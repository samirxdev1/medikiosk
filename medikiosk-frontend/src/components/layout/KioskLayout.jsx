import React from 'react';

const KioskLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-base flex flex-col items-center justify-center p-8 sm:p-12">
      <div className="w-full max-w-[560px] flex flex-col">
        {children}
      </div>
    </div>
  );
};

export default KioskLayout;
