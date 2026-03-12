import React from 'react';
import Applications from './Applications';

// simply reuse the main applications list which already includes a "reanalyze" button
// the separate route exists so the tools menu can link here, but we display the same
// UI for convenience.
const RecruitmentAIReanalyze: React.FC = () => {
  return <Applications />;
};

export default RecruitmentAIReanalyze;