import type { Metadata } from 'next';
import ContentSection from '@/components/ContentSection';

export const metadata: Metadata = {
    title: 'Support Center',
    description: 'Get help with Carelysis. Read FAQs or contact our support team.',
};

export default function SupportPage() {
    // We'll use a simple CSS-based accordion or just styled cards since it's a server component by default
    // and we want it to be static and searchable.
    return (
        <ContentSection title="Support Center">
            <div className="mb-16">
                <p className="text-xl text-center text-gray-400 font-light max-w-2xl mx-auto">
                    Everything you need to know about using Carelysis, from understanding your health score to managing your data.
                </p>
            </div>

            <div className="mb-16">
                <h3 className="text-2xl font-bold mb-8 text-white border-b border-white/10 pb-4">Frequently Asked Questions</h3>

                <div className="space-y-6">
                    <div className="glass-card p-6 rounded-2xl border border-white/5 hover:border-teal-500/30 transition-colors">
                        <h4 className="text-lg font-bold text-white mb-3">How does the AI food scanning work?</h4>
                        <p className="text-gray-400 leading-relaxed font-light">Carelysis uses Google's advanced Gemini AI to analyze photos of your meals. It identifies ingredients, estimates portion sizes, and calculates nutritional values automatically with high precision.</p>
                    </div>

                    <div className="glass-card p-6 rounded-2xl border border-white/5 hover:border-teal-500/30 transition-colors">
                        <h4 className="text-lg font-bold text-white mb-3">How accurate are the daily scores?</h4>
                        <p className="text-gray-400 leading-relaxed font-light">Our scoring algorithm is personalized to your biometrics and goals. While highly accurate for general wellness tracking and habit formation, it should not replace professional medical advice.</p>
                    </div>

                    <div className="glass-card p-6 rounded-2xl border border-white/5 hover:border-teal-500/30 transition-colors">
                        <h4 className="text-lg font-bold text-white mb-3">Can I share data with my family?</h4>
                        <p className="text-gray-400 leading-relaxed font-light">Yes! You can create a "Family" group in the app and invite members to share meal logs, view the leaderboard, and send supportive nudges to stay motivated together.</p>
                    </div>

                    <div className="glass-card p-6 rounded-2xl border border-white/5 hover:border-teal-500/30 transition-colors">
                        <h4 className="text-lg font-bold text-white mb-3">Is my data private?</h4>
                        <p className="text-gray-400 leading-relaxed font-light">Absolutely. We use industry-standard encryption and do not share your personal data with third parties for marketing purposes. You have full control over your data and can delete it at any time. See our Privacy Policy for more details.</p>
                    </div>
                </div>
            </div>

            <div className="mt-12 p-10 glass-card rounded-3xl border border-teal-500/20 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-teal-900/20 to-emerald-900/20 z-0"></div>
                <div className="relative z-10">
                    <h3 className="text-3xl font-bold mb-4 text-white">Still need help?</h3>
                    <p className="mb-8 text-gray-400 font-light text-lg">Our dedicated support team typically responds within 24 hours.</p>
                    <a
                        href="mailto:support@carelysis.tech"
                        className="inline-block bg-gradient-primary text-white font-bold py-3 px-10 rounded-full transition-all duration-300 hover:shadow-[0_0_20px_rgba(31,188,156,0.4)] hover:scale-105"
                    >
                        Contact Support
                    </a>
                </div>
            </div>
        </ContentSection>
    );
}
