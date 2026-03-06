'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function MobileNav() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <div className="md:hidden">
            {/* Hamburger Toggle */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 text-gray-300 hover:text-white relative z-50 focus:outline-none"
                aria-label="Toggle menu"
            >
                <div className="w-6 h-5 flex flex-col justify-between items-center relative">
                    <span className={`block h-[2px] w-full bg-current transform transition duration-300 ease-in-out ${isOpen ? 'rotate-45 translate-y-[9px]' : ''}`}></span>
                    <span className={`block h-[2px] w-full bg-current transition duration-300 ease-in-out ${isOpen ? 'opacity-0' : ''}`}></span>
                    <span className={`block h-[2px] w-full bg-current transform transition duration-300 ease-in-out ${isOpen ? '-rotate-45 -translate-y-[9px]' : ''}`}></span>
                </div>
            </button>

            {/* Full Screen Overlay Nav */}
            <div className={`fixed inset-0 bg-[#0B0F19]/95 backdrop-blur-xl z-40 transform transition-transform duration-300 ease-in-out flex flex-col items-center justify-center ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                <nav className="flex flex-col items-center space-y-8 text-2xl font-display font-medium">
                    <Link href="/#features" onClick={() => setIsOpen(false)} className="text-gray-300 hover:text-teal-400 transition-colors">
                        Features
                    </Link>
                    <Link href="/#how-it-works" onClick={() => setIsOpen(false)} className="text-gray-300 hover:text-teal-400 transition-colors">
                        How It Works
                    </Link>
                    <Link href="/support" onClick={() => setIsOpen(false)} className="text-gray-300 hover:text-teal-400 transition-colors">
                        Support
                    </Link>

                    <div className="pt-8 w-full border-t border-white/10 flex justify-center">
                        <Link
                            href="/#download"
                            onClick={() => setIsOpen(false)}
                            className="bg-gradient-primary text-white font-bold py-3 px-8 rounded-full shadow-[0_0_20px_rgba(31,188,156,0.3)] w-full max-w-[200px] text-center text-lg"
                        >
                            Get the App
                        </Link>
                    </div>
                </nav>
            </div>
        </div>
    );
}
