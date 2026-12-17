import { TMediaBlockRequestData } from "../../../../types/blocks/internal-blocks/media/data-types/media.request-data.type";
import { IMediaDownloadConfig } from "../../../../types/blocks/internal-blocks/media/data-types/media.download-config.type";
import { EDataTypes } from "../../../../types/data-types/base-data-type.type";

export interface IMediaFrontendPayload {
  mediaType: TMediaBlockRequestData;
  mimeType: string;
  fileName: string;
  dataUrl: string;
  byteLength: number;
}

const MEDIA_MIME: Record<TMediaBlockRequestData, string> = {
  [EDataTypes.IMAGE]: "image/png",
  [EDataTypes.VIDEO]: "video/mp4",
  [EDataTypes.AUDIO]: "audio/mpeg",
  [EDataTypes.PDF]: "application/pdf",
  [EDataTypes.ANY_FILE]: "application/octet-stream",
  [EDataTypes.BYTES]: "application/octet-stream",
};

const MEDIA_EXTENSION: Record<TMediaBlockRequestData, string> = {
  [EDataTypes.IMAGE]: "png",
  [EDataTypes.VIDEO]: "mp4",
  [EDataTypes.AUDIO]: "mp3",
  [EDataTypes.PDF]: "pdf",
  [EDataTypes.ANY_FILE]: "bin",
  [EDataTypes.BYTES]: "bin",
};

export class MediaFrontendPayload {
  static create(
    mediaType: TMediaBlockRequestData,
    buffer: Buffer,
    blockId: number,
    downloadConfig: IMediaDownloadConfig | null,
  ): IMediaFrontendPayload {
    const detected = this.detectMime(buffer);
    const mimeType = detected?.mimeType ?? MEDIA_MIME[mediaType];
    const fileName = this.resolveFileName(
      mediaType,
      blockId,
      downloadConfig,
      detected?.extension,
    );
    return {
      mediaType,
      mimeType,
      fileName,
      dataUrl: `data:${mimeType};base64,${buffer.toString("base64")}`,
      byteLength: buffer.byteLength,
    };
  }

  private static detectMime(
    buffer: Buffer,
  ): { mimeType: string; extension: string } | null {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { mimeType: "image/jpeg", extension: "jpg" };
    }
    if (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return { mimeType: "image/png", extension: "png" };
    }
    if (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    ) {
      return { mimeType: "image/webp", extension: "webp" };
    }
    if (buffer.length >= 6 && buffer.toString("ascii", 0, 3) === "GIF") {
      return { mimeType: "image/gif", extension: "gif" };
    }
    if (buffer.length >= 2 && buffer.toString("ascii", 0, 2) === "BM") {
      return { mimeType: "image/bmp", extension: "bmp" };
    }
    return null;
  }

  static defaultExtension(mediaType: TMediaBlockRequestData): string {
    return MEDIA_EXTENSION[mediaType];
  }

  private static resolveFileName(
    mediaType: TMediaBlockRequestData,
    blockId: number,
    downloadConfig: IMediaDownloadConfig | null,
    detectedExtension?: string,
  ): string {
    const rawName = this.sanitize(
      downloadConfig?.fileName?.trim() || `media-${blockId}-${Date.now()}`,
    );
    const extension = this.normalizeExtension(
      downloadConfig?.fileExtension ??
        detectedExtension ??
        this.defaultExtension(mediaType),
    );
    if (rawName.toLowerCase().endsWith(`.${extension}`)) {
      return rawName;
    }
    return `${rawName}.${extension}`;
  }

  private static normalizeExtension(extension: string): string {
    return this.sanitize(extension.replace(/^\./, "").trim() || "bin");
  }

  private static sanitize(value: string): string {
    return value.replace(/[\\/:*?"<>|]/g, "_").replace(/\.\./g, "_");
  }
}
