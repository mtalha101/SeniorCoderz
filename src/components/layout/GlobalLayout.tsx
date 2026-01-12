import React from 'react';

interface GlobalLayoutProps {
    children: React.ReactNode;
}

const GlobalLayout: React.FC<GlobalLayoutProps> = ({ children }) => {
    return (
        <>
            {children}
        </>
    );
};

export default GlobalLayout;
