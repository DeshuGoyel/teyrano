import React from 'react';
import { useApp, NavTab } from '../../context/AppContext';
import { VIEW_LABS_MODULE } from '../../lib/labs';

/**
 * R1: a direct link (hash, bookmark) to a view whose labs module is off in this
 * build lands here instead of rendering the disabled view. The sentence states
 * what is missing and who can enable it - no dead end, no fake capability.
 */
export const NotEnabledView: React.FC<{ tab: NavTab }> = ({ tab }) => {
  const { setActiveTab } = useApp();
  const module = VIEW_LABS_MODULE[tab];
  return (
    <div
      className="mx-auto max-w-md rounded-2xl border border-[#E8E6E1] bg-[#FFFFFF] p-6 text-center"
      role="status"
    >
      <h2 className="text-base font-bold text-[#1D1F1E]">This module is not enabled</h2>
      <p className="mt-2 text-xs leading-relaxed text-[#5C615D]">
        {module
          ? `'${module}' is an optional labs module. An operator can enable it by adding it to LABS_MODULES (backend) and VITE_LABS_MODULES (this build).`
          : 'This view is not part of this build.'}
      </p>
      <button
        onClick={() => setActiveTab('properties')}
        className="mt-4 rounded-lg bg-[#0E7A55] px-4 py-2 text-xs font-semibold text-[#E6FBF3] transition-colors hover:bg-[#0A6346]"
      >
        Back to the catalogue
      </button>
    </div>
  );
};
