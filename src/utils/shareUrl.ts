// Base URL the share link points at. Even without deep linking wired up,
// this gives recipients a clickable link — the website will eventually
// redirect to the App/Play Store or deep-link into the app.
const SHARE_WEB_BASE = 'https://www.brightsproutsapp.com/share';

export const buildShareUrl = (shareCode: string): string =>
  `${SHARE_WEB_BASE}/${shareCode}`;

export const buildShareMessage = (params: {
  shareCode: string;
  packName: string;
  creatorName?: string;
}): string => {
  const { shareCode, packName, creatorName } = params;
  const credit = creatorName ? ` by ${creatorName}` : '';
  return (
    `Check out the "${packName}" pack${credit} I made in BrightSprouts!\n\n` +
    `Open this link in BrightSprouts (Parent Controls → Add Shared Pack) and enter code:\n${shareCode}\n\n` +
    `${buildShareUrl(shareCode)}`
  );
};
