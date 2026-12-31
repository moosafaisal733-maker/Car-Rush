# Adsterra integration note

The uploaded project did not contain an Adsterra publisher script or zone ID. A real Adsterra tag cannot be generated safely without the publisher-specific code from the Adsterra dashboard.

To enable ads, provide the exact script/tag supplied by Adsterra (including its `src`, `data-*` attributes, and zone details). It can then be integrated into an intentional menu/interstitial placement. Do not paste account passwords or API secrets.

Ads are not activated in this build because no publisher tag was supplied. Confirm Adsterra's current rules for in-app WebView traffic before showing the same tag inside an Android APK.
