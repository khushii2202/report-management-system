export const multerErrors: Record<string, { message: string; status: number }> =
  {
    LIMIT_FILE_SIZE: {
      message: "File is too large. Maximum size is 10MB.",
      status: 422,
    },
    LIMIT_FILE_COUNT: {
      message: "Too many files uploaded at once.",
      status: 400,
    },
    LIMIT_UNEXPECTED_FILE: {
      message: "Unexpected file field in the upload request.",
      status: 400,
    },
    LIMIT_PART_COUNT: {
      message: "Too many parts in the request.",
      status: 400,
    },
    LIMIT_FIELD_KEY: { message: "Field name is too long.", status: 400 },
    LIMIT_FIELD_VALUE: { message: "Field value is too long.", status: 400 },
    LIMIT_FIELD_COUNT: { message: "Too many fields.", status: 400 },
  };
