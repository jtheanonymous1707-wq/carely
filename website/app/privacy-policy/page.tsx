import type { Metadata } from 'next';
import ContentSection from '@/components/ContentSection';

export const metadata: Metadata = {
    title: 'Privacy Policy | Carelysis',
    description: 'Carelysis Privacy Policy - How we protect your health data and respect your privacy under GDPR, CCPA, and the EU AI Act.',
};

export default function PrivacyPage() {
    return (
        <ContentSection title="Privacy Policy">
            <p className="lead">Last Updated: February 17, 2026</p>

            <section>
                <h3>1. Introduction</h3>
                <p>Carelysis ("we," "our," or "us"), operated by Carelysis Health Tech, is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your data when you use the Carelysis mobile application (the "App") and our website.</p>
                <p>By using Carelysis, you agree to the collection and use of information in accordance with this policy. We process your data in compliance with the General Data Protection Regulation (GDPR), California Consumer Privacy Act (CCPA), and the EU AI Act.</p>
            </section>

            <section>
                <h3>2. Information We Collect</h3>
                <p>We collect information that you provide directly to us, as well as information collected automatically:</p>
                <ul>
                    <li><strong>Personal Data:</strong> Name, email address, and account credentials.</li>
                    <li><strong>Sensitive Health Data:</strong> Age, gender, height, weight, activity level, dietary preferences, and nutrition logs. <em>We process this data only with your explicit consent.</em></li>
                    <li><strong>Visual Data:</strong> Photos of food you upload for AI analysis.</li>
                    <li><strong>Technical Data:</strong> Device ID, model, operating system, and IP address.</li>
                </ul>
            </section>

            <section>
                <h3>3. Device Permissions</h3>
                <p>To provide its core functionality, the Carelysis App requires certain permissions on your device. These include:</p>
                <ul>
                    <li><strong>Camera:</strong> Used to take photos of your meals for AI identification and nutritional analysis. We only access the camera when you explicitly use the photo capture feature within the App.</li>
                    <li><strong>Photo Library:</strong> Used to allow you to select and upload existing food photos from your device for analysis.</li>
                    <li><strong>Location:</strong> Used during food identification to help our AI better recognize regional food items and ingredients based on your general vicinity.</li>
                </ul>
            </section>

            <section>
                <h3>4. AI Processing & Google Gemini</h3>
                <p>Carelysis uses **Google Gemini AI** to analyze food photos and provide nutritional insights.</p>
                <ul>
                    <li><strong>Purpose:</strong> To identify food items and estimate nutritional values (calories, macros).</li>
                    <li><strong>Data Handling:</strong> Food photos are sent to Google Gemini for processing. According to our integration, these photos are processed for analysis and are not used by Carelysis or our AI partners to train public models without your explicit opt-in.</li>
                    <li><strong>Human Oversight:</strong> In accordance with the EU AI Act, AI outputs are for informational purposes only and should not be treated as medical advice.</li>
                </ul>
            </section>

            <section>
                <h3>5. How We Use Your Information</h3>
                <p>We use your data to:</p>
                <ul>
                    <li>Provide personalized nutrition scores and progress tracking.</li>
                    <li>Operate family sharing and leaderboard features.</li>
                    <li>Improve our AI models through anonymized data (where permitted).</li>
                    <li>Respond to support requests and maintain security.</li>
                </ul>
            </section>

            <section>
                <h3>6. Data Sharing & Third Parties</h3>
                <p>We do not sell your personal data. We share data only with service providers necessary for operation:</p>
                <ul>
                    <li><strong>Supabase / Firebase:</strong> For secure database hosting, cloud functions, and authentication.</li>
                    <li><strong>Google Cloud:</strong> For AI processing services.</li>
                </ul>
            </section>

            <section>
                <h3>7. Your Rights & Account Deletion</h3>
                <p>Depending on your location, you have the following rights:</p>
                <ul>
                    <li><strong>Right to Access:</strong> Request a copy of your personal data.</li>
                    <li><strong>Right to Rectification:</strong> Correct inaccurate information.</li>
                    <li><strong>Right to Erasure ("Right to be Forgotten"):</strong>
                        <p>You have the right to request the permanent deletion of your account and all associated data. You can exercise this right by:</p>
                        <ul>
                            <li>Using the <strong>Delete Account</strong> feature in the App settings (Profile &rarr; Settings &rarr; Danger Zone).</li>
                            <li>Visiting our <a href="/delete-account">Data Deletion Instructions</a> page.</li>
                            <li>Emailing us at <a href="mailto:support@carelysis.tech">support@carelysis.tech</a>.</li>
                        </ul>
                    </li>
                    <li><strong>Right to Data Portability:</strong> Export your data in a structured JSON format (available in Settings).</li>
                    <li><strong>California Rights:</strong> Right to know what data is collected, right to delete, and right to non-discrimination.</li>
                </ul>
            </section>

            <section>
                <h3>8. Data Security & Retention</h3>
                <p>We implement industry-standard security measures, including encryption in transit and at rest. We retain your health data only as long as your account is active. Upon account deletion, your personal and health data is permanently removed from our active databases.</p>
            </section>

            <section>
                <h3>9. Children's Privacy</h3>
                <p>Carelysis is not intended for children under 13. We do not knowingly collect data from children under this age.</p>
            </section>

            <section>
                <h3>10. Contact Us</h3>
                <p>For questions or to exercise your privacy rights, contact our Data Protection Officer at:</p>
                <p>Email: <a href="mailto:support@carelysis.tech">support@carelysis.tech</a></p>
            </section>
        </ContentSection>
    );
}

