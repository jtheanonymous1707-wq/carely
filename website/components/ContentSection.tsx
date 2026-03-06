export default function ContentSection({ title, children, className = '' }: { title?: string, children: React.ReactNode, className?: string }) {
    return (
        <section className={`py-12 md:py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto ${className}`}>
            {title && (
                <h2 className="text-3xl md:text-4xl font-bold mb-8 text-center text-gradient">
                    {title}
                </h2>
            )}
            <div className="prose prose-invert prose-lg max-w-none">
                {children}
            </div>
        </section>
    );
}
