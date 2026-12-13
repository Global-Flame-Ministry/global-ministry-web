import React from 'react';
import { ChevronDown } from 'lucide-react';

interface AdminSelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  icon?: React.ReactNode;
}

const AdminSelect: React.FC<AdminSelectProps> = ({
  icon,
  className = '',
  children,
  ...props
}) => {
  return (
    <div className="relative inline-flex items-center">
      {!!icon && (
        <span className="absolute left-3 text-plum pointer-events-none z-10 flex items-center">
          {icon}
        </span>
      )}
      <select
        {...props}
        className={`
          appearance-none cursor-pointer
          ${icon ? 'pl-9' : 'pl-4'} pr-8 py-2
          text-sm font-medium
          rounded-lg border
          bg-surface 
          text-ink 
          border-control 
          hover:border-plum 
          focus:outline-none focus:ring-2 focus:ring-plum
          focus:border-plum
          transition-all
          ${className}
        `}
      >
        {children}
      </select>
      <ChevronDown className="absolute right-2.5 w-3.5 h-3.5 text-muted pointer-events-none" />
    </div>
  );
};

export default AdminSelect;