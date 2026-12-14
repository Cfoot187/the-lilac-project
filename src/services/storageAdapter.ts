import { FilmTone, PortraitWork, StorageRuntimeInfo, SubmissionDraft } from '../types/gallery';

const STORAGE_KEY = 'lilac_project_submissions_v1';

export function getStorageRuntimeInfo(): StorageRuntimeInfo {
  const apiEndpoint = (import.meta.env.VITE_AWS_API_ENDPOINT as string | undefined)?.trim() || '';
  const cdnDomain = (import.meta.env.VITE_CLOUDFRONT_DOMAIN as string | undefined)?.trim() || '';
  const cognitoClientId =
    (import.meta.env.VITE_COGNITO_CLIENT_ID as string | undefined)?.trim() || '';
  const region = (import.meta.env.VITE_AWS_REGION as string | undefined)?.trim() || 'us-east-1';

  return {
    mode: apiEndpoint ? 'aws-s3' : 'local-prototype',
    region,
    cdnDomain: cdnDomain || 'd1lilac-archive.cloudfront.net',
    apiEndpoint: apiEndpoint.replace(/\/$/, ''),
    cognitoClientId,
  };
}

function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('data:image/jpeg;base64,')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeRemoteWork(raw: unknown): PortraitWork | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !isSafeImageUrl(item.imageUrl)) return null;

  return {
    id: item.id,
    archiveNumber: typeof item.archiveNumber === 'string' ? item.archiveNumber : 'No. 000',
    imageUrl: item.imageUrl,
    caption: typeof item.caption === 'string' ? item.caption : 'Kept between shadow and velvet.',
    quoteStyle:
      item.quoteStyle === 'serif' || item.quoteStyle === 'typewriter' ? item.quoteStyle : 'italic',
    quoteAttribution:
      typeof item.quoteAttribution === 'string' && item.quoteAttribution.trim()
        ? item.quoteAttribution.trim()
        : undefined,
    chapter:
      item.chapter === 'Light & Shadow' ||
      item.chapter === 'Reflections' ||
      item.chapter === 'Erotica'
        ? item.chapter
        : 'After Dark',
    locationLabel: typeof item.locationLabel === 'string' ? item.locationLabel : 'Anonymous',
    submittedDate: typeof item.submittedDate === 'string' ? item.submittedDate : 'Archive',
    curatorialNote:
      typeof item.curatorialNote === 'string'
        ? item.curatorialNote
        : 'Submitted anonymously to The Lilac Project.',
    filmTone: item.filmTone === 'silver' || item.filmTone === 'natural' ? item.filmTone : 'lilac',
    tiltDeg: typeof item.tiltDeg === 'number' ? item.tiltDeg : 0.8,
    imageScale: typeof item.imageScale === 'number' ? item.imageScale : 1.0,
    imageOrigin: typeof item.imageOrigin === 'string' ? item.imageOrigin : '50% 50%',
    status: item.status === 'pending' ? 'pending' : 'curated',
    ageVerified: Boolean(item.ageVerified),
    exifStripped: Boolean(item.exifStripped),
  };
}

/**
 * Strips all EXIF, GPS, camera model, and embedded metadata client-side by
 * rendering the image into an offscreen square canvas and re-encoding it.
 * Also applies the chosen darkroom film grade deterministically.
 */
export async function stripMetadataAndProcessImage(
  file: File,
  filmTone: FilmTone,
  outputSize = 960
): Promise<{ dataUrl: string; blob: Blob }> {
  const bitmapUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Could not decode image file.'));
      image.src = bitmapUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = outputSize;
    canvas.height = outputSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas context unavailable in this browser.');
    }

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - side) / 2;
    const sy = (img.naturalHeight - side) / 2;

    if (filmTone === 'silver') {
      ctx.filter = 'grayscale(100%) contrast(1.08) brightness(0.98)';
    } else if (filmTone === 'lilac') {
      ctx.filter = 'contrast(1.04) saturate(0.86) brightness(0.96)';
    } else {
      ctx.filter = 'contrast(1.03) saturate(0.95)';
    }

    ctx.drawImage(img, sx, sy, side, side, 0, 0, outputSize, outputSize);
    ctx.filter = 'none';

    if (filmTone === 'lilac') {
      ctx.fillStyle = 'rgba(182, 138, 196, 0.12)';
      ctx.fillRect(0, 0, outputSize, outputSize);
    }

    const vignette = ctx.createRadialGradient(
      outputSize / 2,
      outputSize / 2,
      outputSize * 0.32,
      outputSize / 2,
      outputSize / 2,
      outputSize * 0.72
    );
    vignette.addColorStop(0, 'rgba(7, 7, 9, 0)');
    vignette.addColorStop(1, 'rgba(7, 7, 9, 0.24)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, outputSize, outputSize);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result);
          else reject(new Error('Failed to encode sanitized portrait.'));
        },
        'image/jpeg',
        0.88
      );
    });

    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    return { dataUrl, blob };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function loadStoredSubmissions(): PortraitWork[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as PortraitWork[];
  } catch {
    return [];
  }
}

export function saveStoredSubmissions(works: PortraitWork[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(works));
  } catch {
    // Handle storage quota gracefully in prototype mode
  }
}

function formatCurrentMonthYear(): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());
}

/**
 * Fetches curated prints from the live AWS API Gateway + DynamoDB backend.
 */
export async function fetchLiveGallery(): Promise<PortraitWork[]> {
  const runtime = getStorageRuntimeInfo();
  if (runtime.mode !== 'aws-s3' || !runtime.apiEndpoint) return [];

  const response = await fetch(`${runtime.apiEndpoint}/gallery`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error('Could not load curated gallery from AWS.');
  }

  const data = (await response.json()) as { items?: unknown[] };
  return (data.items || [])
    .map(sanitizeRemoteWork)
    .filter((item): item is PortraitWork => item !== null);
}

/**
 * AWS-compliant submission pipeline:
 * 1. Strips all EXIF/GPS metadata client-side via canvas re-encoding.
 * 2. In live AWS mode, posts metadata + 18+ attestation to API Gateway -> Lambda,
 *    receives a short-lived SigV4 presigned S3 PUT URL, and uploads directly to the
 *    private encrypted S3 staging bucket for curator review.
 * 3. In prototype mode, saves the framed Polaroid locally for immediate preview.
 */
export async function submitAnonymousPortrait(
  draft: SubmissionDraft,
  nextSequenceNumber: number
): Promise<PortraitWork> {
  if (!draft.confirmedAdult || !draft.confirmedConsent) {
    throw new Error('Age verification (18+) and subject consent are required.');
  }

  const { dataUrl, blob } = await stripMetadataAndProcessImage(draft.file, draft.filmTone);
  const runtime = getStorageRuntimeInfo();

  if (runtime.mode === 'aws-s3' && runtime.apiEndpoint) {
    const presignResponse = await fetch(`${runtime.apiEndpoint}/submissions/presign`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contentType: 'image/jpeg',
        caption: draft.caption.trim(),
        quoteStyle: draft.quoteStyle,
        quoteAttribution: draft.quoteAttribution.trim(),
        chapter: draft.chapter,
        locationLabel: draft.locationLabel.trim() || 'Anonymous',
        filmTone: draft.filmTone,
        confirmedAdult: true,
        confirmedConsent: true,
      }),
    });

    if (!presignResponse.ok) {
      const errBody = (await presignResponse.json().catch(() => ({}))) as { error?: string };
      throw new Error(errBody.error || 'Could not initialize secure AWS S3 upload.');
    }

    const { id, archiveNumber, uploadUrl } = (await presignResponse.json()) as {
      id: string;
      archiveNumber: string;
      uploadUrl: string;
    };

    const putResponse = await fetch(uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': 'image/jpeg',
      },
      body: blob,
    });

    if (!putResponse.ok) {
      throw new Error('Encrypted S3 staging transfer failed.');
    }

    return {
      id,
      archiveNumber,
      imageUrl: dataUrl,
      caption: draft.caption.trim() || 'Kept between shadow and velvet.',
      quoteStyle: draft.quoteStyle,
      quoteAttribution: draft.quoteAttribution.trim() || undefined,
      chapter: draft.chapter,
      locationLabel: draft.locationLabel.trim() || 'Anonymous',
      submittedDate: formatCurrentMonthYear(),
      curatorialNote:
        'Uploaded to private AWS S3 staging bucket for curator review. All EXIF and GPS metadata was stripped prior to transmission.',
      filmTone: draft.filmTone,
      tiltDeg: 0.8,
      imageScale: 1.0,
      status: 'pending',
      ageVerified: true,
      exifStripped: true,
      isUserSubmitted: true,
    };
  }

  const paddedNumber = String(nextSequenceNumber).padStart(3, '0');
  const subtleTilt = Number((((nextSequenceNumber % 5) - 2) * 0.65).toFixed(2));

  return {
    id: `lilac-sub-${Date.now()}`,
    archiveNumber: `No. ${paddedNumber}`,
    imageUrl: dataUrl,
    caption: draft.caption.trim() || 'Kept between shadow and velvet.',
    quoteStyle: draft.quoteStyle,
    quoteAttribution: draft.quoteAttribution.trim() || undefined,
    chapter: draft.chapter,
    locationLabel: draft.locationLabel.trim() || 'Anonymous',
    submittedDate: formatCurrentMonthYear(),
    curatorialNote:
      'Submitted anonymously to The Lilac Project archive. All embedded EXIF and geolocation metadata was removed prior to archival Polaroid framing.',
    filmTone: draft.filmTone,
    tiltDeg: subtleTilt === 0 ? 0.8 : subtleTilt,
    imageScale: 1.0,
    status: draft.publishImmediately ? 'curated' : 'pending',
    ageVerified: true,
    exifStripped: true,
    isUserSubmitted: true,
  };
}

export type CuratorSignInResult =
  | { status: 'authenticated'; idToken: string }
  | { status: 'new_password_required'; session: string; username: string };

/**
 * Authenticates an admin-provisioned Curator directly against Amazon Cognito.
 * Returns an ID JWT held strictly in React memory (never persisted to localStorage),
 * or a NEW_PASSWORD_REQUIRED challenge when the user was created via the AWS Cognito GUI.
 */
export async function signInCurator(
  email: string,
  password: string
): Promise<CuratorSignInResult> {
  const runtime = getStorageRuntimeInfo();
  if (!runtime.cognitoClientId) {
    throw new Error('Cognito Client ID is not configured in environment variables.');
  }

  const trimmedEmail = email.trim();
  const response = await fetch(`https://cognito-idp.${runtime.region}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
    },
    body: JSON.stringify({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: runtime.cognitoClientId,
      AuthParameters: {
        USERNAME: trimmedEmail,
        PASSWORD: password,
      },
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    ChallengeName?: string;
    Session?: string;
    AuthenticationResult?: { IdToken?: string };
    message?: string;
  };

  if (!response.ok) {
    throw new Error(payload.message || 'Invalid curator credentials.');
  }

  if (payload.ChallengeName === 'NEW_PASSWORD_REQUIRED' && payload.Session) {
    return {
      status: 'new_password_required',
      session: payload.Session,
      username: trimmedEmail,
    };
  }

  if (!payload.AuthenticationResult?.IdToken) {
    throw new Error(payload.message || 'Invalid curator credentials.');
  }

  return { status: 'authenticated', idToken: payload.AuthenticationResult.IdToken };
}

/**
 * Completes the first-login permanent password change for Cognito users created in the AWS Console GUI.
 */
export async function completeCuratorNewPassword(
  username: string,
  newPassword: string,
  session: string
): Promise<string> {
  const runtime = getStorageRuntimeInfo();
  if (!runtime.cognitoClientId) {
    throw new Error('Cognito Client ID is not configured in environment variables.');
  }

  const response = await fetch(`https://cognito-idp.${runtime.region}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.RespondToAuthChallenge',
    },
    body: JSON.stringify({
      ClientId: runtime.cognitoClientId,
      ChallengeName: 'NEW_PASSWORD_REQUIRED',
      Session: session,
      ChallengeResponses: {
        USERNAME: username,
        NEW_PASSWORD: newPassword,
      },
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    AuthenticationResult?: { IdToken?: string };
    message?: string;
  };

  if (!response.ok || !payload.AuthenticationResult?.IdToken) {
    throw new Error(
      payload.message || 'Could not set permanent password. Ensure 12+ chars with upper, lower, number, and symbol.'
    );
  }

  return payload.AuthenticationResult.IdToken;
}

export async function fetchPendingSubmissions(idToken: string): Promise<PortraitWork[]> {
  const runtime = getStorageRuntimeInfo();
  if (!runtime.apiEndpoint) return [];

  const response = await fetch(`${runtime.apiEndpoint}/curator/pending`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
      Accept: 'application/json',
    },
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error('Curator session expired. Please sign in again.');
  }
  if (!response.ok) {
    throw new Error('Could not fetch pending moderation queue.');
  }

  const data = (await response.json()) as { items?: unknown[] };
  return (data.items || [])
    .map(sanitizeRemoteWork)
    .filter((item): item is PortraitWork => item !== null);
}

export async function approveLiveSubmission(id: string, idToken: string): Promise<void> {
  const runtime = getStorageRuntimeInfo();
  const response = await fetch(
    `${runtime.apiEndpoint}/curator/submissions/${encodeURIComponent(id)}/approve`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Failed to approve portrait for publication.');
  }
}

export async function deleteLiveSubmission(id: string, idToken: string): Promise<void> {
  const runtime = getStorageRuntimeInfo();
  const response = await fetch(
    `${runtime.apiEndpoint}/curator/submissions/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error('Failed to remove portrait from AWS storage.');
  }
}
