import React from 'react';

interface AnimatedFieldProps {
  isEditing: boolean;
  editComponent: React.ReactNode;
  viewComponent: React.ReactNode;
  className?: string;
}

export const AnimatedField: React.FC<AnimatedFieldProps> = ({
  isEditing,
  editComponent,
  viewComponent,
  className = ''
}) => {
  return (
    <div className={`transition-all duration-300 ${className}`}>
      <div 
        className={`transition-all duration-300 ${
          isEditing 
            ? 'opacity-100 transform translate-y-0' 
            : 'opacity-0 transform -translate-y-2 pointer-events-none absolute'
        }`}
      >
        {editComponent}
      </div>
      <div 
        className={`transition-all duration-300 ${
          !isEditing 
            ? 'opacity-100 transform translate-y-0' 
            : 'opacity-0 transform translate-y-2 pointer-events-none absolute'
        }`}
      >
        {viewComponent}
      </div>
    </div>
  );
};

interface AnimatedSectionProps {
  children: React.ReactNode;
  isEditing: boolean;
  className?: string;
}

export const AnimatedSection: React.FC<AnimatedSectionProps> = ({
  children,
  isEditing,
  className = ''
}) => {
  return (
    <div 
      className={`transition-all duration-500 ${
        isEditing 
          ? 'ring-2 ring-red-500/20 ring-offset-2 ring-offset-gray-900' 
          : ''
      } ${className}`}
    >
      {children}
    </div>
  );
};
