import type { ID, ImageAsset } from "./common";
import type { AudienceTag } from "./product";

export interface Category {
  id: ID;
  name: string;
  slug: string;
  description?: string;
  image?: ImageAsset;
  audienceTags?: AudienceTag[];
  order?: number;
}

export interface Collection {
  id: ID;
  name: string;
  slug: string;
  description?: string;
  image?: ImageAsset;
  isCurated?: boolean;
}