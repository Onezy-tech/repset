"use client";

import { createContext, ReactNode, useContext, useState } from "react";

interface MobileMenuContextType {
    mobileOpen: boolean;
    setMobileOpen: (open: boolean) => void;
    toggleMobileMenu: () => void;
}

const MobileMenuContext = createContext<MobileMenuContextType | undefined>(undefined);

export function MobileMenuProvider({ children }: { children: ReactNode }) {
    const [mobileOpen, setMobileOpen] = useState(false);

    const toggleMobileMenu = () => {
        setMobileOpen(prev => !prev);
    };

    return (
        <MobileMenuContext.Provider value={{ mobileOpen, setMobileOpen, toggleMobileMenu }}>
            {children}
        </MobileMenuContext.Provider>
    );
}

export function useMobileMenuContext() {
    const context = useContext(MobileMenuContext);
    if (context === undefined) {
        throw new Error("useMobileMenuContext must be used within a MobileMenuProvider");
    }
    return context;
}
