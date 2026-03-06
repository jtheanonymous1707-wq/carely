'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MobileNav from './MobileNav';

export default function Header() {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <header className={`fixed w-full top-0 z-50 transition-all duration-300 ${scrolled ? 'bg-[#0B0F19]/90 backdrop-blur-xl border-b border-white/5 py-3' : 'bg-transparent py-5'}`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center">

                    {/* Logo */}
                    <Link href="/" className="flex items-center space-x-3 group relative z-50">
                        <div className="relative w-10 h-10 group-hover:scale-110 transition-transform duration-300">
                            <Image src="/icon.png" alt="Carelysis Logo" fill className="object-contain" unoptimized />
                        </div>
                        <span className="text-2xl font-bold text-white font-display tracking-wide">
                            Carelysis
                        </span>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center space-x-8 font-medium">
                        <Link href="/#features" className="text-gray-300 hover:text-white hover:text-shadow-glow transition-all text-sm uppercase tracking-wider">
                            Features
                        </Link>
                        <Link href="/#how-it-works" className="text-gray-300 hover:text-white hover:text-shadow-glow transition-all text-sm uppercase tracking-wider">
                            How It Works
                        </Link>
                        <Link href="/support" className="text-gray-300 hover:text-white hover:text-shadow-glow transition-all text-sm uppercase tracking-wider">
                            Support
                        </Link>
                    </nav>

                    {/* Desktop CTA & Mobile Toggle */}
                    <div className="flex items-center space-x-4">
                        <div className="hidden md:block relative z-50">
                            <Link
                                href="/#download"
                                className="bg-gradient-primary text-white font-bold py-2.5 px-6 rounded-full transition-all duration-300 hover:shadow-[0_0_15px_rgba(31,188,156,0.4)] hover:scale-105"
                            >
                                Get the App
                            </Link>
                        </div>

                        {/* Mobile Nav Component */}
                        <div className="md:hidden">
                            <MobileNav />
                        </div>
                    </div>

                </div>
            </div>
        </header>
    );
}
