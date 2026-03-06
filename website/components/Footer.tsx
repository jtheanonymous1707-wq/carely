import Link from 'next/link';
import Image from 'next/image';

export default function Footer() {
    return (
        <footer className="bg-[#0B0F19] border-t border-white/5 pt-16 pb-8 relative overflow-hidden">
            {/* Very faint background blob for footer */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-[500px] bg-teal-900/10 blur-[120px] rounded-full pointer-events-none z-0"></div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 lg:gap-8 mb-16">

                    {/* Brand Column */}
                    <div className="lg:col-span-2">
                        <Link href="/" className="flex items-center space-x-3 mb-6">
                            <Image src="/icon.png" alt="Logo" width={32} height={32} unoptimized />
                            <span className="text-2xl font-bold text-white font-display">Carelysis</span>
                        </Link>
                        <p className="text-gray-400 text-sm leading-relaxed max-w-sm mb-6">
                            AI-powered nutrition tracking for better health and longevity. Decode your wellness and elevate your lifestyle securely.
                        </p>
                    </div>

                    {/* Product Links */}
                    <div>
                        <h4 className="text-white font-bold mb-6">Product</h4>
                        <ul className="space-y-4 text-sm text-gray-400">
                            <li><Link href="/#features" className="hover:text-teal-400 transition-colors">Features</Link></li>
                            <li><Link href="/#how-it-works" className="hover:text-teal-400 transition-colors">How It Works</Link></li>
                            <li><Link href="/#download" className="hover:text-teal-400 transition-colors">Download</Link></li>
                        </ul>
                    </div>

                    {/* Legal Links */}
                    <div>
                        <h4 className="text-white font-bold mb-6">Legal</h4>
                        <ul className="space-y-4 text-sm text-gray-400">
                            <li><Link href="/privacy-policy" className="hover:text-teal-400 transition-colors">Privacy Policy</Link></li>
                            <li><Link href="/terms" className="hover:text-teal-400 transition-colors">Terms of Service</Link></li>
                            <li><Link href="/cookie" className="hover:text-teal-400 transition-colors">Cookie Policy</Link></li>
                        </ul>
                    </div>

                    {/* Support Links */}
                    <div>
                        <h4 className="text-white font-bold mb-6">Support</h4>
                        <ul className="space-y-4 text-sm text-gray-400">
                            <li><Link href="/support" className="hover:text-teal-400 transition-colors">Support Center</Link></li>
                            <li><a href="mailto:support@carelysis.tech" className="hover:text-teal-400 transition-colors">Contact Us</a></li>
                            <li><Link href="/account-delete" className="hover:text-teal-400 transition-colors">Delete Account</Link></li>
                        </ul>
                    </div>
                </div>

                <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center">
                    <p className="text-gray-500 text-xs mb-4 md:mb-0">
                        &copy; {new Date().getFullYear()} Carelysis Health Tech. All rights reserved.
                    </p>
                    <p className="text-gray-500 text-xs flex items-center">
                        Made with <span className="text-red-500 mx-1">❤️</span> for healthier families
                    </p>
                </div>
            </div>
        </footer>
    );
}
