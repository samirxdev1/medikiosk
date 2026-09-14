import React, { createContext, useContext, useState, useEffect } from 'react';

const VisitContext = createContext();

export const useVisit = () => useContext(VisitContext);

export const VisitProvider = ({ children }) => {
  const [visitId, setVisitId] = useState(() => sessionStorage.getItem('visitId') || null);
  const [department, setDepartment] = useState(() => sessionStorage.getItem('department') || null);

  useEffect(() => {
    if (visitId) sessionStorage.setItem('visitId', visitId);
    else sessionStorage.removeItem('visitId');
  }, [visitId]);

  useEffect(() => {
    if (department) sessionStorage.setItem('department', department);
    else sessionStorage.removeItem('department');
  }, [department]);

  const setVisit = (newVisitId, newDepartment) => {
    setVisitId(newVisitId);
    setDepartment(newDepartment);
  };

  const clearVisit = () => {
    setVisitId(null);
    setDepartment(null);
  };

  return (
    <VisitContext.Provider value={{ visitId, department, setVisit, clearVisit }}>
      {children}
    </VisitContext.Provider>
  );
};
