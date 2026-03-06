import React from 'react';

const features = [
    {
        title: "🛒 Grocery Scanner",
        description: "AI-powered shopping companion that analyzes ingredients and nutritional value in real-time.",
        status: "Under Development"
    },
    {
        title: "💊 Supplement Scanner",
        description: "Snap a photo of any supplement label to get a detailed breakdown of benefits and interactions.",
        status: "Under Development"
    },
    {
        title: "🚨 Fall Detection",
        description: "Smart monitoring that alerts family members instantly if a fall is detected.",
        status: "Coming Soon"
    },
    {
        title: "🪪 Emergency Card",
        description: "Instant digital access to your critical medical information and emergency contacts.",
        status: "In Beta"
    }
];

const UpcomingFeatures = () => {
    return (
        <section id="roadmap" className="py-24 bg-[#0B1221] relative overflow-hidden">
            {/* Background decoration */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-emerald-500/5 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                <div className="text-center mb-16">
                    <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">Upcoming Features</h2>
                    <p className="text-gray-400 max-w-2xl mx-auto">
                        We're constantly expanding the Carelysis ecosystem with new tools to protect and improve your family's health.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {features.map((feature, index) => (
                        <div
                            key={index}
                            className="p-8 glass-card border border-white/5 rounded-[2rem] hover:border-emerald-500/30 transition-all duration-300 group relative overflow-hidden h-full flex flex-col"
                        >
                            <div className="absolute top-0 right-0 p-4">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full border border-emerald-400/20">
                                    {feature.status}
                                </span>
                            </div>

                            <h3 className="text-xl font-bold text-white mb-4 mt-2">{feature.title}</h3>
                            <p className="text-gray-400 leading-relaxed text-sm flex-grow">
                                {feature.description}
                            </p>

                            <div className="mt-8 w-12 h-1 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full opacity-20 group-hover:opacity-100 transition-opacity duration-300"></div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default UpcomingFeatures;
