import Link from 'next/link';
import Image from 'next/image';

export default function HeroSection() {
    return (
        <section id="hero" className="relative flex items-center justify-center overflow-hidden pt-28 pb-10">
            {/* Background elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="blob blob-1 top-[-10%] left-[-10%]"></div>
                <div className="blob blob-2 bottom-[-20%] right-[-10%] w-[600px] h-[600px]"></div>
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0B0F19]/50 to-[#0B0F19] z-0"></div>
            </div>

            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">

                    {/* Text Content */}
                    <div className="text-center lg:text-left animate-fade-up">
                        <div className="inline-flex items-center space-x-2 bg-emerald-900/40 text-emerald-400 border border-emerald-500/30 px-3 py-1 rounded-full text-sm font-medium mb-6">
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            <span>Powered by Gemini AI</span>
                        </div>

                        <h1 className="text-4xl lg:text-5xl font-bold tracking-tight mb-4 leading-tight">
                            Decode Your <br className="hidden lg:block" />
                            <span className="text-gradient">Wellness.</span><br />
                            Elevate Your <br className="hidden lg:block" />
                            <span className="text-gradient">Lifestyle.</span>
                        </h1>

                        <p className="text-base text-gray-300 mb-6 max-w-2xl mx-auto lg:mx-0 delay-100 animate-fade-up font-light leading-relaxed">
                            Snap your meals with AI, track health scores, and stay healthy with your family. Stop guessing and start knowing exactly how your choices shape your vitality.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start delay-200 animate-fade-up">
                            {/* App Store Badge */}
                            <Link href="https://apps.apple.com/us/app/carelysis-ai-family-health/id6759237425" className="transform hover:scale-105 hover:-translate-y-1 transition-all duration-300">
                                <div className="bg-black/80 hover:bg-black backdrop-blur-md border border-white/20 rounded-2xl px-6 py-3 flex items-center space-x-4 w-60 justify-center group shadow-xl hover:shadow-emerald-900/50 transition-all duration-300">
                                    <svg className="w-9 h-9 text-white group-hover:text-emerald-400 transition-colors" viewBox="0 0 24 24" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.82-.779.883-1.453 2.337-1.271 3.7.1.034 1.353-.105 2.146-.662.61-.413 1.052-.779 1.412-1.028z" /></svg>
                                    <div className="text-left">
                                        <div className="text-xs text-gray-400 group-hover:text-gray-300">Download on the</div>
                                        <div className="text-xl font-bold leading-none text-white">App Store</div>
                                    </div>
                                </div>
                            </Link>

                            {/* Play Store Badge */}
                            <Link href="https://play.google.com/store/apps/details?id=com.carelysis&pcampaignid=web_share" className="transform hover:scale-105 hover:-translate-y-1 transition-all duration-300">
                                <div className="bg-black/80 hover:bg-black backdrop-blur-md border border-white/20 rounded-2xl px-6 py-3 flex items-center space-x-4 w-60 justify-center group shadow-xl hover:shadow-teal-900/50 transition-all duration-300">
                                    <svg className="w-9 h-9 text-white group-hover:text-teal-400 transition-colors" viewBox="0 0 24 24" fill="currentColor"><path d="M3.609 1.814L13.792 12 3.61 22.186c-.18.1-.34.03-.433-.12V1.933c.09-.15.253-.22.433-.12zM14.613 12.822L17.15 15.358 6.054 21.764 14.613 12.822zM21.157 12.001c0 .546-.289 1.04-.698 1.358l-2.484 1.433-2.544-2.544 2.544-2.544 2.484 1.433c.41.317.698.812.698 1.358zM14.613 11.18L6.054 2.237 17.15 8.643 14.613 11.18z" /></svg>
                                    <div className="text-left">
                                        <div className="text-xs text-gray-400 group-hover:text-gray-300">GET IT ON</div>
                                        <div className="text-xl font-bold leading-none text-white">Google Play</div>
                                    </div>
                                </div>
                            </Link>
                        </div>

                        <div className="mt-5 flex items-center justify-center lg:justify-start space-x-4 delay-300 animate-fade-up text-sm text-gray-400">
                            <div className="flex -space-x-3">
                                {/* Synthetic user avatars */}
                                {[1, 2, 3, 4].map((i) => (
                                    <div key={i} className={`w-8 h-8 rounded-full border-2 border-[#0B0F19] bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-xs text-white font-bold z-[${5 - i}]`}>
                                        {String.fromCharCode(64 + i)}
                                    </div>
                                ))}
                            </div>
                            <p>Join <span className="text-white font-medium">10,000+</span> users tracking daily</p>
                        </div>
                    </div>

                    {/* Hero Graphic */}
                    <div className="relative mx-auto w-full max-w-[160px] lg:max-w-[220px] xl:max-w-[260px] delay-400 animate-fade-up">
                        <div className="absolute inset-0 bg-gradient-to-tr from-teal-500 to-emerald-500 rounded-3xl transform rotate-3 scale-[1.03] opacity-50 blur-xl"></div>
                        <div className="relative glass-card rounded-[2.5rem] p-3 shadow-2xl border border-white/10 glow-teal">
                            <div className="bg-black rounded-[2rem] overflow-hidden border border-gray-800 relative aspect-[1/2.15]">
                                {/* Phone notch */}
                                <div className="absolute top-0 inset-x-0 h-6 bg-black z-20 flex justify-center rounded-b-xl w-32 mx-auto"></div>
                                <Image
                                    src="/screenshots/5.png"
                                    alt="Carelysis Health Score Dashboard"
                                    fill
                                    className="object-cover"
                                    unoptimized
                                    priority
                                />
                            </div>
                        </div>

                        {/* Floating elements */}
                        <div className="absolute -left-8 top-20 glass-card px-4 py-3 rounded-2xl animate-pulse shadow-lg glow-emerald hidden md:block">
                            <div className="flex items-center space-x-3">
                                <span className="text-3xl">🥑</span>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Macros</p>
                                    <p className="font-bold text-emerald-400">Perfect Balance</p>
                                </div>
                            </div>
                        </div>

                        <div className="absolute -right-12 bottom-32 glass-card px-4 py-3 rounded-2xl animate-pulse delay-500 shadow-lg glow-teal hidden md:block">
                            <div className="flex items-center space-x-3">
                                <div className="text-gradient font-bold text-3xl">98</div>
                                <div>
                                    <p className="text-xs text-gray-400 font-bold uppercase">Today's Score</p>
                                    <p className="font-bold text-white tracking-wide">Excellent</p>
                                </div>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
