import Link from 'next/link';
import Image from 'next/image';

export default function DownloadCTA() {
    return (
        <section id="download" className="py-24 relative overflow-hidden bg-[#0B0F19]">
            {/* Background Image / Gradient */}
            <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-gradient-to-r from-teal-900 via-[#0B0F19] to-emerald-900 opacity-40"></div>
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
                <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-teal-500 opacity-20 blur-[100px]"></div>
            </div>

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="glass-card rounded-[3rem] p-12 md:p-20 text-center border border-teal-500/20 shadow-2xl overflow-hidden relative">

                    {/* Decorative App Icon hint */}
                    <div className="absolute -right-20 -top-20 opacity-10 transform rotate-12 pointer-events-none">
                        <Image src="/icon.png" width={400} height={400} alt="Carelysis Accent" unoptimized />
                    </div>

                    <div className="relative z-10 max-w-3xl mx-auto">
                        <h2 className="text-4xl md:text-6xl font-bold mb-6 text-white leading-tight">
                            Start Your Health Journey <span className="text-gradient">Today</span>
                        </h2>
                        <p className="text-xl text-gray-300 mb-10 font-light">
                            Join thousands who have already transformed their nutrition with the power of Carelysis AI. Download now and get your first week's health score free.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-6 justify-center">
                            {/* App Store Badge */}
                            <Link href="https://apps.apple.com/us/app/carelysis-ai-family-health/id6759237425" className="transform hover:scale-105 transition-all duration-300">
                                <div className="bg-black/80 hover:bg-black backdrop-blur-md border border-white/20 rounded-2xl px-6 py-3 flex items-center space-x-4 w-60 justify-center shadow-[0_0_20px_rgba(31,188,156,0.2)] hover:shadow-[0_0_30px_rgba(31,188,156,0.4)] transition-all duration-300">
                                    <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.82-.779.883-1.453 2.337-1.271 3.7.1.034 1.353-.105 2.146-.662.61-.413 1.052-.779 1.412-1.028z" /></svg>
                                    <div className="text-left">
                                        <div className="text-xs text-gray-300">Download on the</div>
                                        <div className="text-2xl font-bold leading-none text-white">App Store</div>
                                    </div>
                                </div>
                            </Link>

                            {/* Play Store Badge */}
                            <Link href="https://play.google.com/store/apps/details?id=com.carelysis&pcampaignid=web_share" className="transform hover:scale-105 transition-all duration-300">
                                <div className="bg-black/80 hover:bg-black backdrop-blur-md border border-white/20 rounded-2xl px-6 py-3 flex items-center space-x-4 w-60 justify-center shadow-[0_0_20px_rgba(52,211,153,0.2)] hover:shadow-[0_0_30px_rgba(52,211,153,0.4)] transition-all duration-300">
                                    <svg className="w-10 h-10 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M3.609 1.814L13.792 12 3.61 22.186c-.18.1-.34.03-.433-.12V1.933c.09-.15.253-.22.433-.12zM14.613 12.822L17.15 15.358 6.054 21.764 14.613 12.822zM21.157 12.001c0 .546-.289 1.04-.698 1.358l-2.484 1.433-2.544-2.544 2.544-2.544 2.484 1.433c.41.317.698.812.698 1.358zM14.613 11.18L6.054 2.237 17.15 8.643 14.613 11.18z" /></svg>
                                    <div className="text-left">
                                        <div className="text-xs text-gray-300">GET IT ON</div>
                                        <div className="text-2xl font-bold leading-none text-white">Google Play</div>
                                    </div>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
