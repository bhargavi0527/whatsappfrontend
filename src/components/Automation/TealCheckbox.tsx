import React from 'react';

function TealCheckbox({ checked, className = '' }) {
  return (
    <span
      className={`relative w-6 h-6 flex items-center justify-center border-2 rounded-md border-[#00b2bb] bg-white transition-all duration-150 ${className}`}
      style={{ minWidth: '24px', minHeight: '24px' }}
    >
      <svg
        width="18" height="18" viewBox="0 0 18 18" fill="none"
        className={`transition-opacity duration-150 ${checked ? 'opacity-100' : 'opacity-0'}`}
      >
        <path d="M5 9.5L8 12.5L13 6.5" stroke="#00b2bb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default TealCheckbox; 