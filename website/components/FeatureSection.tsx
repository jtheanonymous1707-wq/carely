import Image from 'next/image';

interface FeatureSectionProps {
    id?: string;
    title: string;
    subtitle: string;
    description: string;
    bullets: { icon: string; title: string; text: string }[];
    imagePath: string;
    imageAlt: string;
    layout?: 'left' | 'right';
    accentColor?: 'teal' | 'emerald';
}

export default function FeatureSection({
    id,
    title,
    subtitle,
    description,
    bullets,
    imagePath,
    imageAlt,
    layout = 'left',
    accentColor = 'teal'
}: FeatureSectionProps) {
    const isImageLeft = layout === 'left';
    const gradientClass = accentColor === 'teal' ? 'text-gradient' : 'text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-green-500';
    const glowClass = accentColor === 'teal' ? 'glow-teal' : 'glow-emerald';

    return (
        <section id={id} className="py-24 overflow-hidden relative">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className={`flex flex-col ${isImageLeft ? 'lg:flex-row' : 'lg:flex-row-reverse'} gap-16 items-center`}>

                    {/* Image Area */}
                    <div className="w-full lg:w-1/2 flex justify-center relative">
                        {/* Decorative background for the image */}
                        <div className={`absolute inset-0 bg-gradient-to-br ${accentColor === 'teal' ? 'from-teal-500/20 to-transparent' : 'from-emerald-500/20 to-transparent'} rounded-full blur-3xl transform scale-75`}></div>

                        <div className={`relative z-10 p-2 glass-card rounded-[2.5rem] w-full max-w-[280px] border border-white/5 ${glowClass} transform transition-transform hover:scale-[1.02] duration-500`}>
                            <div className="relative aspect-[1/2.15] rounded-[2rem] overflow-hidden bg-black">
                                <Image
                                    src={imagePath}
                                    alt={imageAlt}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                    sizes="(max-width: 768px) 100vw, 50vw"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Text Content */}
                    <div className="w-full lg:w-1/2 space-y-8">
                        <div>
                            <span className={`inline-block py-1 font-semibold uppercase tracking-wider text-sm mb-4 ${gradientClass}`}>
                                {subtitle}
                            </span>
                            <h2 className="text-4xl md:text-5xl font-bold mb-6 text-white leading-tight">
                                {title}
                            </h2>
                            <p className="text-xl text-gray-400 font-light leading-relaxed">
                                {description}
                            </p>
                        </div>

                        <div className="space-y-6 pt-4">
                            {bullets.map((bullet, idx) => (
                                <div key={idx} className="flex items-start space-x-4">
                                    <div className="flex-shrink-0 w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-xl shadow-inner">
                                        {bullet.icon}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-white mb-1">{bullet.title}</h3>
                                        <p className="text-gray-400 leading-relaxed">{bullet.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
