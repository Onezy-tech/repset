/**
 * Gym payments management component
 * This will be implemented in task 6.2
 */

import React from 'react';

interface GymPaymentsProps {
  gymId: string;
}

const GymPayments: React.FC<GymPaymentsProps> = ({ gymId }) => {
  return (
    <div className="gym-payments">
      {/* Component implementation will be added in task 6.2 */}
      <div>GymPayments - {gymId}</div>
    </div>
  );
};

export default GymPayments;