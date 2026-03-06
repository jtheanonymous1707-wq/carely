export default function StatsBar() {
    return (
        <section className="py-12 border-y border-white/5 bg-white/[0.02] backdrop-blur-sm relative z-20">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center divide-x divide-white/10">

                    <div className="p-4">
                        <div className="text-4xl md:text-5xl font-bold text-gradient font-display mb-2">10K+</div>
                        <div className="text-sm md:text-base text-gray-400 uppercase tracking-wider font-medium">Meals Analyzed</div>
                    </div>

                    <div className="p-4">
                        <div className="text-4xl md:text-5xl font-bold text-white font-display mb-2">99<span className="text-teal-500">%</span></div>
                        <div className="text-sm md:text-base text-gray-400 uppercase tracking-wider font-medium">Uptime Guarantee</div>
                    </div>

                    <div className="p-4">
                        <div className="text-4xl md:text-5xl font-bold text-gradient font-display mb-2">7</div>
                        <div className="text-sm md:text-base text-gray-400 uppercase tracking-wider font-medium">Diet Models</div>
                    </div>

                    <div className="p-4">
                        <div className="text-4xl md:text-5xl font-bold text-white font-display mb-2">1k+</div>
                        <div className="text-sm md:text-base text-gray-400 uppercase tracking-wider font-medium">Families</div>
                    </div>

                </div>
            </div>
        </section>
    );
}
