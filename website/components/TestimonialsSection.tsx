export default function TestimonialsSection() {
    const testimonials = [
        {
            quote: "Carelysis completely changed how I look at food. The Gemini AI scanning is magical, and the health scores keep me accountable without the stress of manual tracking.",
            author: "Sarah J.",
            role: "Lost 15 lbs with High-Protein model",
            avatar: "S"
        },
        {
            quote: "As a busy dad, keeping the whole family healthy was tough. The family leaderboard feature turned nutrition into a fun, supportive game for all of us.",
            author: "Michael T.",
            role: "Family Leaderboard Champion",
            avatar: "M"
        },
        {
            quote: "I've tried every macro tracker out there. Carelysis is the only one that feels effortless. Snap, scan, and you're done. Brilliant execution.",
            author: "Elena R.",
            role: "Fitness Coach",
            avatar: "E"
        }
    ];

    return (
        <section className="py-24 bg-[#0B0F19] relative border-t border-white/5">
            <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-emerald-500/5 to-transparent pointer-events-none"></div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="text-center mb-16">
                    <span className="text-gradient font-semibold tracking-wider uppercase text-sm mb-4 inline-block">Success Stories</span>
                    <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">Loved by Thousands</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {testimonials.map((t, i) => (
                        <div key={i} className="glass-card p-8 rounded-3xl relative group hover:-translate-y-2 transition-transform duration-300">
                            {/* Quote icon */}
                            <div className="text-4xl text-teal-500/30 font-serif absolute top-6 left-6 mb-4 leading-none">"</div>

                            <p className="text-gray-300 text-lg leading-relaxed relative z-10 pt-4 mb-8 font-light italic">
                                {t.quote}
                            </p>

                            <div className="flex items-center space-x-4">
                                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-400 to-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                    {t.avatar}
                                </div>
                                <div>
                                    <h4 className="text-white font-bold">{t.author}</h4>
                                    <p className="text-sm text-teal-400">{t.role}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
