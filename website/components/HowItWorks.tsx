export default function HowItWorks() {
    const steps = [
        {
            num: "01",
            title: "Snap a Photo",
            desc: "Point your camera at any meal or scan a barcode. No manual entry needed.",
            icon: "📷"
        },
        {
            num: "02",
            title: "AI Analysis",
            desc: "Our Gemini-powered engine instantly identifies ingredients and calculates exact macros.",
            icon: "🧠"
        },
        {
            num: "03",
            title: "Track & Improve",
            desc: "Review your personalized daily health score and discover ways to optimize your diet.",
            icon: "📈"
        }
    ];

    return (
        <section id="how-it-works" className="py-24 bg-[#0B0F19] relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="text-center mb-20">
                    <span className="text-gradient font-semibold tracking-wider uppercase text-sm mb-4 inline-block">The Process</span>
                    <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">How Carelysis Works</h2>
                    <p className="text-xl text-gray-400 max-w-2xl mx-auto font-light">
                        Three simple steps to transform your relationship with food and take control of your wellness journey.
                    </p>
                </div>

                <div className="relative">
                    {/* Connecting Line for Desktop */}
                    <div className="hidden lg:block absolute top-1/2 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-teal-500/0 via-teal-500/50 to-emerald-500/0 -translate-y-1/2"></div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-8">
                        {steps.map((step, idx) => (
                            <div key={idx} className="relative glass-card p-10 rounded-3xl text-center group hover:border-teal-500/30 transition-colors duration-300">
                                {/* Number Badge */}
                                <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-12 h-12 bg-gray-900 border border-teal-500/50 rounded-full flex items-center justify-center text-teal-400 font-bold font-display z-20 shadow-[0_0_15px_rgba(20,184,166,0.3)]">
                                    {step.num}
                                </div>

                                <div className="text-6xl mb-6 mt-4 group-hover:scale-110 transition-transform duration-300 transform-gpu">
                                    {step.icon}
                                </div>
                                <h3 className="text-2xl font-bold text-white mb-4">{step.title}</h3>
                                <p className="text-gray-400 leading-relaxed font-light">{step.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
