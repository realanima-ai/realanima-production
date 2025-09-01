
'use client';

import React from 'react';
import { useResponsive } from '@/hooks/useResponsive';

interface MobileLayoutProps {
  children: React.ReactNode;
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  showSidebar?: boolean;
  onCloseSidebar?: () => void;
}

export const MobileLayout: React.FC<MobileLayoutProps> = ({
  children,
  sidebar,
  header,
  showSidebar,
  onCloseSidebar
}) => {
  const { isMobile, classes } = useResponsive();

  if (!isMobile) {
    return (
      <div className="flex h-screen">
        {sidebar && <div className="w-80">{sidebar}</div>}
        <div className="flex-1 flex flex-col">
          {header}
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className={`${classes.container} relative`}>
      {/* Mobile Header */}
      {header && (
        <div className={`${classes.header} border-b border-gray-800/30`}>
          {header}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        {children}
      </div>

      {/* Mobile Sidebar Overlay */}
      {showSidebar && sidebar && (
        <>
          <div 
            className="mobile-sidebar-overlay"
            onClick={onCloseSidebar}
          />
          <div className={`mobile-sidebar bg-gray-950 ${showSidebar ? 'open' : ''}`}>
            {sidebar}
          </div>
        </>
      )}
    </div>
  );
};
