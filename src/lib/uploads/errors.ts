export type UploadErrorCode =
  | "too_large"
  | "empty"
  | "unsupported_type"
  | "corrupt"
  | "too_many_pixels"
  | "unsafe_svg"
  | "encrypted_pdf"
  | "empty_pdf"
  | "invalid_crop"
  | "limit_reached"
  | "busy";

/** Upload failure with a message that is safe and helpful to show the user. */
export class UploadError extends Error {
  constructor(
    public readonly code: UploadErrorCode,
    message: string,
    public readonly status = 422,
  ) {
    super(message);
    this.name = "UploadError";
  }
}
