/**
 * Gym classes management component
 * This will be implemented in task 7.2
 */

import React from 'react';

interface GymClassesProps {
  gymId: string;
}

const GymClasses: React.FC<GymClassesProps> = ({ gymId }) => {
  return (
    <div className="gym-classes">
      {/* Component implementation will be added in task 7.2 */}
      <div>GymClasses - {gymId}</div>
    </div>
  );
};

export default GymClasses;