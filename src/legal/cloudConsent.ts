/**
 * Consent shown when the user turns ON "Enable cloud AI features".
 *
 * ⚠️ PLACEHOLDER TEXT. A lawyer must replace everything in CLOUD_CONSENT_TEXT.
 * Bump CLOUD_CONSENT_VERSION whenever the text changes.
 *
 * The user must tick every item in CLOUD_CONSENT_ACKNOWLEDGEMENTS before the
 * setting can be turned on. Consent is asked again every time the setting is
 * turned on, not only the first time.
 */
export const CLOUD_CONSENT_VERSION = '0.1.0-placeholder';

export const CLOUD_CONSENT_TITLE = 'Enable cloud AI features?';

export const CLOUD_CONSENT_TEXT = `[PLACEHOLDER LEGAL TEXT — TO BE REPLACED BY COUNSEL BEFORE RELEASE]

When cloud AI features are enabled, content you choose to use with those features (such as procedure text, limitations, transcripts or recordings) will be sent over the internet to a third-party online AI service for processing. [PLACEHOLDER: name of provider, what is sent, retention, location of processing, subprocessors.]

You are solely responsible for making sure you have the right to share that content. [PLACEHOLDER]

You must NOT upload classified information, export-controlled information (for example, material controlled under ITAR or the EAR), controlled unclassified information, proprietary operator or manufacturer material you are not authorized to share, or any other restricted material. [PLACEHOLDER]

You can turn cloud AI features off at any time in Settings. Turning them off stops future uploads; it does not recall content already sent. [PLACEHOLDER: deletion and retention terms.]

[END OF PLACEHOLDER TEXT]`;

export const CLOUD_CONSENT_ACKNOWLEDGEMENTS = [
  {
    id: 'sent_online',
    text: 'I understand that content I use with cloud AI features will be sent to an online AI service.',
  },
  {
    id: 'right_to_share',
    text: 'I am responsible for having the right to share any content I send.',
  },
  {
    id: 'no_restricted',
    text: 'I will not upload classified, export-controlled or otherwise restricted material.',
  },
] as const;
