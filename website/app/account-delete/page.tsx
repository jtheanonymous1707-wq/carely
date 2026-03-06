import type { Metadata } from 'next';
import ContentSection from '@/components/ContentSection';

export const metadata: Metadata = {
    title: 'Data Deletion Instructions',
    description: 'Instructions for deleting your Carelysis account and associated data.',
};

export default function DeleteAccountPage() {
    return (
        <ContentSection title="Request Data Deletion">
            <p className="lead">
                We value your privacy and data rights. If you wish to delete your account and all associated data, you may do so at any time using one of the methods below.
            </p>

            <div className="grid md:grid-cols-2 gap-8 my-12">
                <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700">
                    <h3 className="text-xl font-bold mb-4 text-white">Method 1: In-App Deletion</h3>
                    <p className="text-gray-400 mb-4">The fastest way to delete your data is directly through the Carelysis mobile app:</p>
                    <ol className="list-decimal pl-5 space-y-2 text-gray-300">
                        <li>Open the Carelysis App</li>
                        <li>Go to <strong>Profile</strong> tab</li>
                        <li>Tap on <strong>Settings</strong> (gear icon)</li>
                        <li>Scroll to the bottom "Danger Zone"</li>
                        <li>Tap <strong>Delete Account</strong></li>
                        <li>Confirm your choice</li>
                    </ol>
                </div>

                <div className="bg-gray-800 p-8 rounded-2xl border border-gray-700">
                    <h3 className="text-xl font-bold mb-4 text-white">Method 2: Email Request</h3>
                    <p className="text-gray-400 mb-4">If you cannot access the app, you may request deletion via email:</p>
                    <ol className="list-decimal pl-5 space-y-2 text-gray-300">
                        <li>Email us at <a href="mailto:support@carelysis.tech" className="text-teal-400 hover:underline">support@carelysis.tech</a></li>
                        <li>Subject Line: <strong>Data Deletion Request</strong></li>
                        <li>Include your registered email address</li>
                        <li>We will process your request within 7 business days</li>
                    </ol>
                </div>
            </div>

            <h3>What data will be deleted?</h3>
            <p>When you delete your account, the following data is permanently removed from our systems:</p>
            <ul>
                <li>Profile information (name, age, biometrics)</li>
                <li>Login credentials (email, password hash)</li>
                <li>All food logs and photos</li>
                <li>Health scores and history</li>
                <li>Family group associations</li>
            </ul>
            <p className="bg-yellow-900/30 p-4 rounded-lg border border-yellow-700/50 text-yellow-200 text-sm">
                <strong>Note:</strong> This action is irreversible. Once deleted, your data cannot be recovered.
            </p>
        </ContentSection>
    );
}
