import React, { createContext, useContext, useState, useEffect } from 'react';

const PatientContext = createContext();

export const usePatient = () => useContext(PatientContext);

export const PatientProvider = ({ children }) => {
  const [patient, setPatient] = useState(() => {
    const saved = sessionStorage.getItem('patient');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    if (patient) {
      sessionStorage.setItem('patient', JSON.stringify(patient));
    } else {
      sessionStorage.removeItem('patient');
    }
  }, [patient]);

  const clearPatient = () => {
    setPatient(null);
  };

  return (
    <PatientContext.Provider value={{ patient, setPatient, clearPatient }}>
      {children}
    </PatientContext.Provider>
  );
};
