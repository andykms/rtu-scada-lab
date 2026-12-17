import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { IMediaDownloadConfig } from "../../../../types/blocks/internal-blocks/media/data-types/media.download-config.type";
import { IMediaFrontendPayload } from "./media-frontend.payload";

export class MediaStore {
  private readonly items: IMediaFrontendPayload[] = [];

  constructor(private readonly maxStoredItems: number | null) {}

  remember(payload: IMediaFrontendPayload) {
    if (this.maxStoredItems == null || this.maxStoredItems <= 0) {
      return;
    }
    this.items.push(payload);
    while (this.items.length > this.maxStoredItems) {
      this.items.shift();
    }
  }

  async saveIfConfigured(
    buffer: Buffer,
    fileName: string,
    downloadConfig: IMediaDownloadConfig | null,
  ): Promise<void> {
    const directory = downloadConfig?.defaultDownloadDirectoryPath?.trim();
    if (!directory) {
      return;
    }
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, fileName), buffer);
  }
}
