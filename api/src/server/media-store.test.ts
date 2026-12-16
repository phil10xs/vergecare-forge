import { join } from "path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  docFilesDurable,
  mediaKind,
  safeFilename,
  uploadPath,
} from "./media-store";

vi.mock("@vercel/blob", () => ({
  put: vi.fn(),
  del: vi.fn(),
}));
vi.mock("fs/promises", () => ({
  mkdir: vi.fn(),
  unlink: vi.fn(),
  writeFile: vi.fn(),
}));

describe("mediaKind", () => {
  it("classifies photos, videos, audio, and rejects the rest", () => {
    expect(mediaKind("image/png")).toBe("photo");
    expect(mediaKind("video/mp4")).toBe("video");
    expect(mediaKind("audio/webm")).toBe("audio");
    expect(mediaKind("application/pdf")).toBeNull();
    expect(mediaKind("")).toBeNull();
  });
});

describe("safeFilename", () => {
  it("strips paths and unsafe characters", () => {
    expect(safeFilename("../../etc/passwd")).toBe("passwd");
    expect(safeFilename("my photo(1).PNG")).toBe("my_photo_1_.PNG");
    expect(safeFilename("")).toBe("capture");
  });
});

describe("saveUpload", () => {
  const previous = process.env.BLOB_READ_WRITE_TOKEN;

  afterEach(() => {
    vi.clearAllMocks();
    if (previous === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = previous;
  });

  it("rejects files over the 500 MB cap without touching disk", async () => {
    const { saveUpload } = await import("./media-store");
    await expect(
      saveUpload("job-1", "big.mp4", "video/mp4", {
        length: 501 * 1024 * 1024,
      } as Buffer),
    ).rejects.toThrow("File exceeds the 500 MB limit");
  });

  it("stores to Blob and returns the URL when the token is set", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "token";
    const { saveUpload } = await import("./media-store");
    const { put } = await import("@vercel/blob");
    const { writeFile } = await import("fs/promises");
    vi.mocked(put).mockResolvedValue({
      url: "https://blob.example/checkins/job-1/photo-abc.png",
    } as never);
    const result = await saveUpload(
      "job-1",
      "photo.png",
      "image/png",
      Buffer.from([1, 2, 3]),
    );
    expect(result).toEqual({
      kind: "photo",
      filename: "https://blob.example/checkins/job-1/photo-abc.png",
      sizeBytes: 3,
    });
    expect(put).toHaveBeenCalledOnce();
    expect(writeFile).not.toHaveBeenCalled();
  });

  it("falls back to disk when the token is missing", async () => {
    delete process.env.BLOB_READ_WRITE_TOKEN;
    const { saveUpload } = await import("./media-store");
    const { put } = await import("@vercel/blob");
    const { writeFile } = await import("fs/promises");
    const result = await saveUpload(
      "job-1",
      "photo.png",
      "image/png",
      Buffer.from([1, 2, 3]),
    );
    expect(result.kind).toBe("photo");
    expect(result.filename).toMatch(/\.png$/);
    expect(result.filename).not.toMatch(/^https?:/);
    expect(put).not.toHaveBeenCalled();
    expect(writeFile).toHaveBeenCalledOnce();
  });
});

describe("uploadPath", () => {
  it("resolves inside the uploads root", () => {
    expect(uploadPath("job-1", "a.png")).toBe(
      join(process.cwd(), "uploads", "job-1", "a.png"),
    );
  });

  it("rejects traversal", () => {
    expect(() => uploadPath("..", "x")).toThrow("Invalid path");
  });
});

describe("docFilesDurable", () => {
  const previous = process.env.BLOB_READ_WRITE_TOKEN;

  afterEach(() => {
    if (previous === undefined) delete process.env.BLOB_READ_WRITE_TOKEN;
    else process.env.BLOB_READ_WRITE_TOKEN = previous;
  });

  it("uses Blob only when the token is set", () => {
    process.env.BLOB_READ_WRITE_TOKEN = "token";
    expect(docFilesDurable()).toBe(true);
    delete process.env.BLOB_READ_WRITE_TOKEN;
    expect(docFilesDurable()).toBe(false);
  });
});
