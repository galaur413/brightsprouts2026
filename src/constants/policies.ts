export interface PolicySection {
  heading: string;
  body: string;
}

export interface PolicyContent {
  title: string;
  lastUpdated: string;
  sections: PolicySection[];
}

export const PRIVACY_POLICY: PolicyContent = {
  title: 'Privacy Policy',
  lastUpdated: 'February 25, 2026',
  sections: [
    {
      heading: 'Information We Collect',
      body: 'Account Information\nWhen you create an account through Apple Sign-In or Google Sign-In, we receive your name and email address as provided by the identity provider. We use this solely for account management and purchase restoration.\n\nUser-Created Content\nPhotos and voice recordings you create for custom games are stored locally on your device. If you upgrade to Premium, this content may be synced to our cloud service (Firebase) so you can access it across devices. We do not access, review, or share your user-created content.\n\nPurchase Information\nSubscription purchases are processed entirely by Apple through the App Store or by Google through the Play Store. We verify subscription status directly through StoreKit and Google Play Billing. We do not collect or store payment information such as credit card numbers.',
    },
    {
      heading: 'Information We Do NOT Collect',
      body: '\u2022 We do not collect personal information from children.\n\u2022 We do not use analytics or tracking SDKs.\n\u2022 We do not display advertisements.\n\u2022 We do not collect location data.\n\u2022 We do not share or sell data to third parties.',
    },
    {
      heading: "Children's Privacy (COPPA Compliance)",
      body: 'Bright Sprouts is designed for use by toddlers under parental supervision. The app does not collect any personal information from children. All account creation and purchase flows are gated behind a parent-only verification screen. We comply with the Children\u2019s Online Privacy Protection Act (COPPA) and do not knowingly collect data from children under 13.',
    },
    {
      heading: 'Data Storage and Security',
      body: 'Account data is stored securely using Firebase Authentication and Firestore with industry-standard encryption. User-created content (photos and recordings) is stored on-device by default. Premium users\u2019 content is synced via Firebase Cloud Storage with encryption in transit and at rest.',
    },
    {
      heading: 'Third-Party Services',
      body: '\u2022 Firebase (Google) \u2014 Authentication and cloud data storage\n\u2022 Apple App Store / Google Play Store \u2014 Payment processing and subscription management\n\nThese services have their own privacy policies. We encourage you to review them.',
    },
    {
      heading: 'Data Deletion',
      body: 'You can delete your account and all associated data at any time from the Parent Controls screen within the app. This permanently removes your account information and any cloud-synced content.',
    },
    {
      heading: 'Changes to This Policy',
      body: 'We may update this Privacy Policy from time to time. We will notify you of material changes by updating the "Last updated" date above.',
    },
    {
      heading: 'Contact Us',
      body: 'If you have any questions about this Privacy Policy, please contact us at support@brightsproutsapp.com.',
    },
  ],
};

export const TERMS_OF_USE: PolicyContent = {
  title: 'Terms of Use',
  lastUpdated: 'February 25, 2026',
  sections: [
    {
      heading: 'Description of Service',
      body: 'Bright Sprouts is a toddler learning application for children ages 1\u20134. The app provides image recognition and vocabulary games using built-in game packs and user-created content. The application requires direct parental supervision during use.',
    },
    {
      heading: 'Subscriptions',
      body: 'Free Tier\nThe free version includes access to 6 game packs and the ability to create 1 custom game with up to 4 tiles.\n\nPremium Subscription\n\u2022 Monthly: $4.99/month\n\u2022 Yearly: $47.99/year\n\nPremium unlocks all 14 game packs, unlimited custom games, and up to 9 tiles per game. Subscriptions are billed through your Apple ID account and automatically renew unless cancelled at least 24 hours before the end of the current period.\n\nManaging Your Subscription\nYou can manage or cancel your subscription at any time in your device\u2019s Settings > Apple ID > Subscriptions. Cancellation becomes effective at the end of the current billing cycle. Partial period refunds are not available.',
    },
    {
      heading: 'User-Created Content',
      body: 'You retain full ownership of all photos and voice recordings you create within the app. Through cloud sync features, you grant us a limited right to store and transmit this content solely for the purpose of providing the service.',
    },
    {
      heading: 'Acceptable Use',
      body: 'You agree not to:\n\u2022 Use the app for unlawful purposes\n\u2022 Attempt reverse engineering or modification\n\u2022 Upload inappropriate, harmful, or rights-infringing content\n\u2022 Share account credentials',
    },
    {
      heading: 'Intellectual Property',
      body: 'All content included in the app \u2014 game pack images, icons, designs, and code \u2014 is the property of Bright Sprouts and is protected by copyright and intellectual property laws.',
    },
    {
      heading: 'Disclaimers',
      body: 'The app is provided "as is" without warranties of any kind. We do not guarantee error-free or uninterrupted operation. This educational tool is not a substitute for direct parental teaching.',
    },
    {
      heading: 'Limitation of Liability',
      body: 'Bright Sprouts shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the app.',
    },
    {
      heading: 'Changes to These Terms',
      body: 'We reserve the right to modify these Terms at any time. Continued use of the app after changes constitutes acceptance of the updated Terms.',
    },
    {
      heading: 'Contact',
      body: 'For questions about these Terms, contact us at support@brightsproutsapp.com.',
    },
  ],
};
