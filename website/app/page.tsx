import HeroSection from '@/components/HeroSection';
import StatsBar from '@/components/StatsBar';
import FeatureSection from '@/components/FeatureSection';
import HowItWorks from '@/components/HowItWorks';
import TestimonialsSection from '@/components/TestimonialsSection';
import UpcomingFeatures from '@/components/UpcomingFeatures';
import DownloadCTA from '@/components/DownloadCTA';

export default function Home() {
    return (
        <div className="overflow-hidden">
            <HeroSection />
            <StatsBar />

            {/* Features Module */}
            <div id="features" className="bg-[#0B0F19]">
                <FeatureSection
                    id="scanner"
                    title="📸 AI Food Scanning"
                    subtitle="Instant Nutrition"
                    description="Our advanced Gemini AI immediately identifies thousands of foods and ingredients, providing you with exact macronutrient breakdowns without any manual entry."
                    bullets={[
                        { icon: "⚡", title: "Lightning Fast", text: "Results directly from your camera in seconds." },
                        { icon: "🎯", title: "High Accuracy", text: "Detects portion sizes and complex meals seamlessly." }
                    ]}
                    imagePath="/screenshots/1.png"
                    imageAlt="Food Scanning Result"
                    layout="left"
                    accentColor="teal"
                />

                <FeatureSection
                    id="scoring"
                    title="🎯 The Dynamic Health Score"
                    subtitle="Your Daily Overview"
                    description="We calculate a daily Health Score based on caloric precision, macro-balance, food quality, and consistency. Understand your overall wellness at a single glance."
                    bullets={[
                        { icon: "📊", title: "Macro Tracking", text: "Visual bars for Carbs, Protein, Fats, Fiber, Sugar, and Sodium." },
                        { icon: "💪", title: "Smart Feedback", text: "Get actionable advice to improve your score for the next meal." }
                    ]}
                    imagePath="/screenshots/5.png"
                    imageAlt="Health Score Dashboard"
                    layout="right"
                    accentColor="emerald"
                />

                <FeatureSection
                    id="diet-models"
                    title="🧬 Tailored Wellness Models"
                    subtitle="Built for your body"
                    description="Everyone's body is different. Choose from specialized scoring models designed to help you achieve your specific health goals, from muscle growth to longevity."
                    bullets={[
                        { icon: "🥑", title: "Keto & Low Carb", text: "Strict macro tracking for fat adaptation." },
                        { icon: "⏱️", title: "Intermittent Fasting", text: "Focuses on meal quality during eating windows." }
                    ]}
                    imagePath="/screenshots/2.png"
                    imageAlt="Diet Scoring Models"
                    layout="left"
                    accentColor="teal"
                />

                <FeatureSection
                    id="family"
                    title="👨‍👩‍👧‍👦 Collective Wellness"
                    subtitle="Wellness is a team sport"
                    description="Health journeys are better together. Connect your family to share progress, celebrate milestones, and build sustainable habits as a team."
                    bullets={[
                        { icon: "🏆", title: "Family Leaderboard", text: "Friendly competition based on healthy choices, not just calories." },
                        { icon: "👏", title: "Supportive Nudges", text: "Send cheers to motivate your loved ones daily." }
                    ]}
                    imagePath="/screenshots/3.png"
                    imageAlt="Family Leaderboard"
                    layout="right"
                    accentColor="emerald"
                />
            </div>

            <HowItWorks />
            <UpcomingFeatures />
            <TestimonialsSection />
            <DownloadCTA />
        </div>
    );
}
