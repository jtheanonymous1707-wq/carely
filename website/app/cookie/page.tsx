import type { Metadata } from 'next';
import ContentSection from '@/components/ContentSection';

export const metadata: Metadata = {
    title: 'Cookie Policy | Carelysis',
    description: 'Learn how Carelysis uses cookies and local storage to provide a secure and personalized experience.',
};

export default function CookiePolicyPage() {
    return (
        <ContentSection title="Cookie Policy">
            <p className="lead">Last Updated: February 17, 2026</p>

            <section>
                <h3>1. Introduction</h3>
                <p>Carelysis ("we," "our," or "us") uses cookies and similar technologies, such as local storage and session storage, to provide, protect, and improve our services. This Cookie Policy explains how and why we use these technologies and the choices you have.</p>
            </section>

            <section>
                <h3>2. What are Cookies and Tracking Technologies?</h3>
                <ul>
                    <li><strong>Cookies:</strong> Small text files stored on your device when you visit a website.</li>
                    <li><strong>Local Storage / Session Storage:</strong> Web storage technologies that allow us to store data locally in your browser. Unlike cookies, this data is not sent to the server with every request, making it more efficient for mobile-first applications.</li>
                </ul>
            </section>

            <section>
                <h3>3. How We Use These Technologies</h3>
                <p>We use these technologies for the following purposes:</p>
                <ul>
                    <li><strong>Authentication & Security:</strong> We use local storage to maintain your login session via Supabase. This keeps you logged in as you navigate the app or website.</li>
                    <li><strong>App Performance:</strong> We store temporary user preferences (like theme settings) to ensure a smooth experience without needing to fetch data from the server constantly.</li>
                    <li><strong>Analytics:</strong> We may use basic anonymized identifiers to understand how users interact with our website to improve our interface. We do not use "tracking" or "advertising" cookies for third-party marketing.</li>
                </ul>
            </section>

            <section>
                <h3>4. Your Choices</h3>
                <p>Most web browsers allow you to control cookies and storage through their settings. However, if you limit the ability of websites to set cookies or use local storage, you may worsen your overall user experience, and in our case, <strong>you will not be able to log in or use your account features</strong>, as these technologies are strictly necessary for our authentication system.</p>
            </section>

            <section>
                <h3>5. Contact Us</h3>
                <p>If you have any questions about our use of cookies, please contact us at:</p>
                <p>Email: <a href="mailto:support@carelysis.tech">support@carelysis.tech</a></p>
            </section>
        </ContentSection>
    );
}
