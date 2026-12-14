export type GalleryChapter = 'After Dark' | 'Light & Shadow' | 'Reflections' | 'Erotica';

export type FilmTone = 'natural' | 'silver' | 'lilac';

export type QuoteStyle = 'italic' | 'serif' | 'typewriter';

export type CurationStatus = 'curated' | 'pending';

export interface PortraitWork {
  id: string;
  archiveNumber: string;
  imageUrl: string;
  /** User-submitted quote printed onto the Polaroid bottom border */
  caption: string;
  quoteStyle?: QuoteStyle;
  quoteAttribution?: string;
  chapter: GalleryChapter;
  locationLabel: string;
  submittedDate: string;
  curatorialNote: string;
  filmTone: FilmTone;
  tiltDeg: number;
  /** Slight optical crop scale so full-bleed photos sit cleanly inside the Polaroid aperture */
  imageScale?: number;
  imageOrigin?: string;
  status: CurationStatus;
  ageVerified: boolean;
  exifStripped: boolean;
  isUserSubmitted?: boolean;
}

export interface SubmissionDraft {
  file: File;
  caption: string;
  quoteStyle: QuoteStyle;
  quoteAttribution: string;
  chapter: GalleryChapter;
  locationLabel: string;
  filmTone: FilmTone;
  confirmedAdult: boolean;
  confirmedConsent: boolean;
  publishImmediately: boolean;
}

export interface StorageRuntimeInfo {
  mode: 'aws-s3' | 'local-prototype';
  region: string;
  cdnDomain: string;
  apiEndpoint: string;
  cognitoClientId: string;
}
