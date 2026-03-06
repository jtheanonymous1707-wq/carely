import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const outfit = Outfit({ subsets: ['latin'], variable: '--font-display' });

export const metadata: Metadata = {
    metadataBase: new URL('https://carelysis.tech'),
    title: {
        default: 'Carelysis - AI Nutrition Coach',
        template: '%s | Carelysis',
    },
    description: 'AI-powered nutrition tracking app that helps you lose weight and build healthy habits through personalized photo analysis.',
    openGraph: {
        type: 'website',
        locale: 'en_US',
        url: 'https://carelysis.tech',
        siteName: 'Carelysis',
        title: 'Carelysis - AI Nutrition Coach',
        description: 'AI-powered nutrition tracking app for better health and longevity.',
        images: [
            {
                url: '/icon.png',
                width: 1200,
                height: 630,
                alt: 'Carelysis App Preview',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Carelysis - AI Nutrition Coach',
        description: 'Snap photos of your food and get instant AI nutrition analysis.',
        creator: '@carelysis',
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    // Structured Data for Software Application
    const structuredData = {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        "name": "Carelysis",
        "operatingSystem": "iOS, Android",
        "applicationCategory": "HealthAndFitnessApplication",
        "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD"
        },
        "description": "AI-powered nutrition tracking app that helps you lose weight and build healthy habits through personalized photo analysis.",
        "image": "https://carelysis.tech/icon.png"
    };

    return (
        <html lang="en" className={`${inter.variable} ${outfit.variable} scroll-smooth`}>
            <head>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
                />
            </head>
            <body className="bg-[#0B0F19] text-white min-h-screen flex flex-col antialiased selection:bg-teal-500 selection:text-white">
                <Header />
                <main className="flex-grow">
                    {children}
                </main>
                <Footer />
            </body>
        </html>
    );
}
