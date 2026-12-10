import Script from 'next/script';
import { getLaunchOsAdsConfig, hasGoogleMeasurementTags } from '@/lib/analytics/ads-config';

/**
 * Loads GA4 + Google Ads gtag for LaunchOS (Askable-style).
 * Uses beforeInteractive so the tag is present in initial HTML / view-source
 * (required for Google Ads tag diagnostics on statically prerendered pages).
 */
export function GoogleMeasurementTags() {
  const config = getLaunchOsAdsConfig();
  if (!hasGoogleMeasurementTags(config)) {
    return null;
  }

  const { gaMeasurementId, googleAdsId, gtmId } = config;
  const primaryId = gaMeasurementId || googleAdsId;

  return (
    <>
      {gtmId ? (
        <Script id="launchos-gtm" strategy="beforeInteractive">{`
          (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
          new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
          j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
          'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
          })(window,document,'script','dataLayer','${gtmId}');
        `}</Script>
      ) : null}

      {primaryId ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${primaryId}`}
            strategy="beforeInteractive"
          />
          <Script id="launchos-gtag-init" strategy="beforeInteractive">{`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            ${gaMeasurementId ? `gtag('config', '${gaMeasurementId}');` : ''}
            ${googleAdsId ? `gtag('config', '${googleAdsId}');` : ''}
          `}</Script>
        </>
      ) : null}
    </>
  );
}
